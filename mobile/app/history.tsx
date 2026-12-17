import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { getRoutineWithDays, listRoutines } from '../db/repositories/routineRepository';
import type { RoutineExerciseDetail } from '../db/repositories/routineRepository';
import { AppScreen, BottomNavigation, Card, LoadingState } from '../components/ui';
import { useDatabase, LOCAL_USER_ID } from '../components/DatabaseProvider';
import { theme } from '../components/theme';
import Storage from 'expo-sqlite/kv-store';

const WEEKDAY_NAMES: Record<number, string> = {
  1: 'Lunes',
  2: 'Martes',
  3: 'Mi?rcoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'S?bado',
  7: 'Domingo',
};

const REST_OPTIONS = [1, 2, 3] as const;

function getTodayWeekday(): number {
  // getDay() usa la zona horaria local del dispositivo: 0=domingo, 1=lunes...
  const jsDay = new Date().getDay();
  return jsDay === 0 ? 7 : jsDay;
}

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

type Phase = 'idle' | 'working' | 'resting';

interface SessionState {
  exerciseIndex: number;
  setIndex: number; // 0-based
  weights: Record<string, string>; // key: exerciseId:setNumber
}

function storageKey(date: string): string {
  return `gymrats.training.${date}`;
}

function todayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function TrainingScreen() {
  const { database, isReady } = useDatabase();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exercises, setExercises] = useState<RoutineExerciseDetail[]>([]);

  const [phase, setPhase] = useState<Phase>('idle');
  const [restMinutes, setRestMinutes] = useState<number>(3);
  const [restRemaining, setRestRemaining] = useState(180);
  const [showRestOptions, setShowRestOptions] = useState(false);
  const [exerciseIndex, setExerciseIndex] = useState(0);
  const [setIndex, setSetIndex] = useState(0);
  const [weights, setWeights] = useState<Record<string, string>>({});
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const todayWeekday = useMemo(() => getTodayWeekday(), []);
  const todayName = WEEKDAY_NAMES[todayWeekday] ?? 'Hoy';
  const dateKey = useMemo(() => todayKey(), []);

  const currentExercise = exercises[exerciseIndex] ?? null;

  const load = useCallback(async () => {
    if (!database) return;
    setLoading(true);
    setError(null);
    try {
      const routines = await listRoutines(database, LOCAL_USER_ID);
      const routine = routines[0];
      if (!routine) {
        setExercises([]);
        return;
      }
      const detail = await getRoutineWithDays(database, routine.id);
      const today = detail?.days.find((day) => day.weekday === todayWeekday);
      const dayExercises = today?.exercises ?? [];
      setExercises(dayExercises);

      const raw = await Storage.getItem(storageKey(dateKey));
      if (raw) {
        const parsed = JSON.parse(raw) as SessionState;
        setExerciseIndex(Math.min(parsed.exerciseIndex ?? 0, Math.max(dayExercises.length - 1, 0)));
        setSetIndex(parsed.setIndex ?? 0);
        setWeights(parsed.weights ?? {});
      } else {
        setExerciseIndex(0);
        setSetIndex(0);
        setWeights({});
      }
      setPhase('idle');
      setRestRemaining(restMinutes * 60);
    } catch (cause) {
      console.error('Error cargando entrenamiento:', cause);
      setError('No se pudo cargar el entrenamiento de hoy.');
    } finally {
      setLoading(false);
    }
  }, [database, dateKey, restMinutes, todayWeekday]);

  useFocusEffect(
    useCallback(() => {
      if (isReady) {
        void load();
      }
      return () => {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
      };
    }, [isReady, load]),
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const persist = useCallback(async (next: SessionState) => {
    try {
      await Storage.setItem(storageKey(dateKey), JSON.stringify(next));
    } catch (cause) {
      console.error('No se pudo guardar el progreso:', cause);
    }
  }, [dateKey]);

  const setWeightForCurrent = useCallback((value: string) => {
    if (!currentExercise) return;
    const key = `${currentExercise.id}:${setIndex + 1}`;
    setWeights((prev) => {
      const next = { ...prev, [key]: value };
      void persist({ exerciseIndex, setIndex, weights: next });
      return next;
    });
  }, [currentExercise, exerciseIndex, persist, setIndex]);

  const currentWeight = useMemo(() => {
    if (!currentExercise) return '';
    const key = `${currentExercise.id}:${setIndex + 1}`;
    return weights[key] ?? (currentExercise.targetWeightKg > 0 ? String(currentExercise.targetWeightKg) : '');
  }, [currentExercise, setIndex, weights]);

  function stopTimer(): void {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function startRestWithAdvance(nextExerciseIndex: number, nextSetIndex: number): void {
    stopTimer();
    const total = restMinutes * 60;
    setPhase('resting');
    setRestRemaining(total);
    timerRef.current = setInterval(() => {
      setRestRemaining((prev) => {
        if (prev <= 1) {
          stopTimer();
          setExerciseIndex(nextExerciseIndex);
          setSetIndex(nextSetIndex);
          setPhase('idle');
          return restMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
  }

  function handlePrimaryPress(): void {
    if (!currentExercise) return;
    if (phase === 'idle') {
      setPhase('working');
      return;
    }
    if (phase === 'working') {
      const key = `${currentExercise.id}:${setIndex + 1}`;
      const value = currentWeight;
      const nextWeights = { ...weights, [key]: value };
      setWeights(nextWeights);

      const totalSets = currentExercise.targetSets;
      let nextSetIndex = setIndex + 1;
      let nextExerciseIndex = exerciseIndex;

      if (nextSetIndex >= totalSets) {
        if (exerciseIndex + 1 < exercises.length) {
          nextExerciseIndex = exerciseIndex + 1;
          nextSetIndex = 0;
        } else {
          nextExerciseIndex = exerciseIndex;
          nextSetIndex = totalSets - 1;
          // ?ltimo: igual descansamos y quedamos ah?
        }
      }

      void persist({ exerciseIndex: nextExerciseIndex, setIndex: nextSetIndex, weights: nextWeights });
      // Si era la ?ltima serie del ?ltimo ejercicio, no avanzar m?s
      const isLast = (setIndex + 1 >= totalSets) && (exerciseIndex + 1 >= exercises.length);
      if (isLast) {
        startRestWithAdvance(exerciseIndex, Math.max(totalSets - 1, 0));
      } else {
        startRestWithAdvance(nextExerciseIndex, nextSetIndex);
      }
      return;
    }
    if (phase === 'resting') {
      // saltar descanso manualmente
      stopTimer();
      // m?s simple: recalcular
      const totalSets = currentExercise.targetSets;
      const isLast = (setIndex + 1 >= totalSets) && (exerciseIndex + 1 >= exercises.length);
      if (isLast) {
        setExerciseIndex(exerciseIndex);
        setSetIndex(Math.max(totalSets - 1, 0));
      } else if (setIndex + 1 >= totalSets) {
        setExerciseIndex(exerciseIndex + 1);
        setSetIndex(0);
      } else {
        setExerciseIndex(exerciseIndex);
        setSetIndex(setIndex + 1);
      }
      setPhase('idle');
      setRestRemaining(restMinutes * 60);
    }
  }

  const primaryLabel =
    phase === 'idle' ? 'Iniciar' : phase === 'working' ? 'Descanso' : formatTime(restRemaining);

  const primaryHint =
    phase === 'working'
      ? 'Est?s en la serie. Pulsa cuando termines.'
      : phase === 'resting'
        ? 'Descansando... toca para saltar.'
        : 'Pulsa para iniciar la serie.';

  return (
    <View style={styles.root}>
      <AppScreen scroll={false} contentStyle={styles.screenContent}>
        <View style={styles.main}>
          <Card style={styles.containerCard}>
            <Text style={styles.dayTitle}>{todayName}</Text>
            <View style={styles.divider} />

            <ScrollView style={styles.listArea} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
              {!isReady || loading ? <LoadingState label="Cargando entrenamiento..." /> : null}
              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              {isReady && !loading && !error && !currentExercise ? (
                <View style={styles.emptyWrap}>
                  <Text style={styles.emptyTitle}>No hay ejercicios para hoy</Text>
                  <Text style={styles.emptyText}>
                    Configura la rutina de {todayName.toLowerCase()} en la pesta?a Rutinas.
                  </Text>
                </View>
              ) : null}

              {isReady && !loading && !error && currentExercise ? (
                <View style={styles.exerciseBlock}>
                  <View style={styles.exerciseHeader}>
                    <Text style={styles.exerciseLabel}>EJERCICIO</Text>
                    <Text style={styles.exerciseName} numberOfLines={2}>{currentExercise.exerciseName}</Text>
                    <Text style={styles.exerciseMeta}>{currentExercise.muscle}</Text>
                  </View>

                  <View style={styles.indicatorsRow}>
                    <View style={styles.indicatorCard}>
                      <Text style={styles.indicatorLabel}>SERIE</Text>
                      <Text style={styles.indicatorValue}>
                        {setIndex + 1}
                        <Text style={styles.indicatorValueMuted}>/{currentExercise.targetSets}</Text>
                      </Text>
                    </View>
                    <View style={styles.indicatorCard}>
                      <Text style={styles.indicatorLabel}>REPS</Text>
                      <Text style={styles.indicatorValue}>{currentExercise.targetReps}</Text>
                    </View>
                  </View>

                  <View style={styles.weightCard}>
                    <View style={styles.weightCardHeader}>
                      <View style={styles.weightTextGroup}>
                        <Text style={styles.weightLabel}>PESO</Text>
                        <Text style={styles.weightValueHint}>Se guarda por serie</Text>
                      </View>
                      <View style={styles.weightInputWrap}>
                        <TextInput
                          accessibilityLabel="Peso de la serie"
                          keyboardType="numeric"
                          onChangeText={setWeightForCurrent}
                          placeholder={String(currentExercise.targetWeightKg ?? 0)}
                          placeholderTextColor={theme.colors.muted}
                          style={styles.weightInput}
                          value={currentWeight}
                        />
                        <Text style={styles.weightUnit}>kg</Text>
                      </View>
                    </View>
                  </View>

                  <Text style={styles.hintText}>{primaryHint}</Text>
                </View>
              ) : null}
            </ScrollView>

            <View style={styles.restSelectorWrap}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: showRestOptions }}
                onPress={() => setShowRestOptions((v) => !v)}
                style={styles.restSelectorHeader}
              >
                <View>
                  <Text style={styles.restSelectorLabel}>DESCANSO</Text>
                  <Text style={styles.restSelectorValue}>{restMinutes} min</Text>
                </View>
                <Text style={styles.restSelectorChevron}>{showRestOptions ? '?' : '?'}</Text>
              </Pressable>
              {showRestOptions ? (
                <View style={styles.restOptionsRow}>
                  {REST_OPTIONS.map((option) => {
                    const selected = option === restMinutes;
                    return (
                      <Pressable
                        key={option}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => {
                          setRestMinutes(option);
                          if (phase !== 'resting') {
                            setRestRemaining(option * 60);
                          }
                          setShowRestOptions(false);
                        }}
                        style={[styles.restOption, selected && styles.restOptionSelected]}
                      >
                        <Text style={[styles.restOptionText, selected && styles.restOptionTextSelected]}>
                          {option} min
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </View>

            <View style={styles.actionsRow}>
              <Pressable
                accessibilityRole="button"
                disabled={!currentExercise}
                onPress={handlePrimaryPress}
                style={({ pressed }) => [
                  styles.actionButton,
                  phase === 'resting' ? styles.restAction : styles.primaryAction,
                  styles.actionFull,
                  !currentExercise && styles.actionDisabled,
                  pressed && currentExercise && styles.actionPressed,
                ]}
              >
                <Text style={styles.primaryActionText}>{primaryLabel}</Text>
              </Pressable>
            </View>
          </Card>
        </View>
      </AppScreen>
      <BottomNavigation active="training" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  screenContent: {
    flex: 1,
    paddingBottom: 0,
  },
  main: {
    flex: 1,
  },
  containerCard: {
    flex: 1,
    width: '100%',
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
    marginBottom: 0,
  },
  dayTitle: {
    color: theme.colors.ink,
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.typography.sectionTitle,
    lineHeight: 28,
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
  },
  divider: {
    backgroundColor: theme.colors.borderSubtle,
    height: 1,
    marginBottom: theme.spacing.md,
  },
  listArea: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: theme.spacing.sm,
  },
  exerciseBlock: {
    flex: 1,
    gap: theme.spacing.md,
    paddingTop: theme.spacing.xs,
  },
  exerciseHeader: {
    gap: 6,
    paddingBottom: theme.spacing.xs,
  },
  exerciseLabel: {
    color: theme.colors.muted,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.typography.status,
    letterSpacing: 1.5,
  },
  exerciseName: {
    color: theme.colors.ink,
    fontFamily: theme.fontFamily.bold,
    fontSize: 32,
    lineHeight: 38,
  },
  exerciseMeta: {
    color: theme.colors.muted,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.typography.secondary,
    lineHeight: theme.typography.secondaryLineHeight,
  },
  indicatorsRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginTop: 76,
  },
  indicatorCard: {
    flex: 1,
    backgroundColor: theme.colors.background,
    borderColor: theme.colors.borderSubtle,
    borderRadius: theme.radius.card,
    borderWidth: 1,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
    minHeight: 88,
    justifyContent: 'center',
    alignItems: 'center',
  },
  indicatorLabel: {
    color: theme.colors.muted,
    fontFamily: theme.fontFamily.medium,
    fontSize: 11,
    letterSpacing: 1.1,
    marginBottom: 8,
    textAlign: 'center',
  },
  indicatorValue: {
    color: theme.colors.ink,
    fontFamily: theme.fontFamily.bold,
    fontSize: 24,
    lineHeight: 30,
    textAlign: 'center',
  },
  indicatorValueMuted: {
    color: theme.colors.muted,
    fontFamily: theme.fontFamily.medium,
    fontSize: 16,
  },
  weightCard: {
    backgroundColor: theme.colors.background,
    borderColor: theme.colors.borderSubtle,
    borderRadius: theme.radius.card,
    borderWidth: 1,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    minHeight: 88,
    justifyContent: 'center',
  },
  weightCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },
  weightTextGroup: {
    flex: 1,
    gap: 4,
    alignItems: 'flex-start',
  },
  weightLabel: {
    color: theme.colors.muted,
    fontFamily: theme.fontFamily.medium,
    fontSize: 11,
    letterSpacing: 1.1,
  },
  weightValueHint: {
    color: theme.colors.ink,
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.typography.body,
    lineHeight: 22,
  },
  weightInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: theme.spacing.sm,
    minHeight: 52,
    width: 132,
  },
  weightInput: {
    flex: 1,
    color: theme.colors.ink,
    fontFamily: theme.fontFamily.semibold,
    fontSize: 20,
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: 0,
    minWidth: 0,
    textAlign: 'right',
  },
  weightUnit: {
    color: theme.colors.muted,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.typography.secondary,
    marginLeft: theme.spacing.xs,
  },
  hintText: {
    color: theme.colors.muted,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.typography.secondary,
    lineHeight: theme.typography.secondaryLineHeight,
    marginTop: 'auto',
    paddingTop: theme.spacing.sm,
  },
  restSelectorWrap: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderSubtle,
    paddingTop: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  restSelectorHeader: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  restSelectorLabel: {
    color: theme.colors.muted,
    fontFamily: theme.fontFamily.medium,
    fontSize: 11,
    letterSpacing: 1.1,
    marginBottom: 4,
  },
  restSelectorValue: {
    color: theme.colors.ink,
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.typography.body,
  },
  restSelectorChevron: {
    color: theme.colors.muted,
    fontSize: 14,
    fontFamily: theme.fontFamily.medium,
  },
  restOptionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  restOption: {
    flex: 1,
    minHeight: 44,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
  },
  restOptionSelected: {
    borderColor: theme.colors.accent,
    backgroundColor: theme.colors.darkMuted,
  },
  restOptionText: {
    color: theme.colors.muted,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.typography.secondary,
  },
  restOptionTextSelected: {
    color: theme.colors.ink,
    fontFamily: theme.fontFamily.semibold,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
    gap: theme.spacing.xs,
    minHeight: 180,
  },
  emptyTitle: {
    color: theme.colors.ink,
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.typography.body,
    textAlign: 'center',
  },
  emptyText: {
    color: theme.colors.muted,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.typography.secondary,
    lineHeight: theme.typography.secondaryLineHeight,
    textAlign: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.xs,
  },
  actionButton: {
    alignItems: 'center',
    borderRadius: theme.radius.button,
    justifyContent: 'center',
    minHeight: 56,
    paddingHorizontal: theme.spacing.md,
  },
  actionFull: {
    flex: 1,
  },
  primaryAction: {
    backgroundColor: theme.colors.accent,
  },
  restAction: {
    backgroundColor: theme.colors.darkMuted,
    borderColor: theme.colors.border,
    borderWidth: 1,
  },
  secondaryAction: {
    backgroundColor: 'transparent',
    borderColor: theme.colors.border,
    borderWidth: 1,
  },
  primaryActionText: {
    color: theme.colors.ink,
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.typography.body,
    textAlign: 'center',
  },
  secondaryActionText: {
    color: theme.colors.ink,
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.typography.secondary,
    textAlign: 'center',
  },
  actionDisabled: {
    opacity: 0.4,
  },
  actionPressed: {
    opacity: 0.85,
  },
  errorText: {
    color: theme.colors.danger,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.typography.secondary,
    paddingVertical: theme.spacing.md,
    textAlign: 'center',
  },
});
