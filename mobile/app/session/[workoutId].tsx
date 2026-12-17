import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getExercise } from '../../db/repositories/exerciseRepository';
import { getRoutineWithDays } from '../../db/repositories/routineRepository';
import { createSetEntry, listSetEntries } from '../../db/repositories/setEntryRepository';
import {
  finishWorkout,
  listWorkoutExercises,
} from '../../db/repositories/workoutRepository';
import type { Exercise, RoutineExercise, SetEntry, WorkoutExercise } from '../../db/types';
import { useDatabase, LOCAL_USER_ID } from '../../components/DatabaseProvider';
import { useRestTimer } from '../../components/useRestTimer';
import {
  getLastSetsByExercise,
  getNextSetDefaults,
  type ExerciseHistory,
} from '../../components/workoutHistory';
import { ActionButton, AppScreen, Card, LoadingState, PageTitle } from '../../components/ui';
import { theme } from '../../components/theme';

interface ActiveExercise {
  workoutExercise: WorkoutExercise;
  exercise: Exercise | null;
  sets: SetEntry[];
  targetSets: number;
  restSecs: number;
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
  const remainder = (seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainder}`;
}

function parseReps(value: string): number | null {
  const reps = Number(value.trim());
  return Number.isInteger(reps) && reps > 0 ? reps : null;
}

function parseWeight(value: string): number | null {
  if (!value.trim()) {
    return null;
  }
  const weight = Number(value.replace(',', '.'));
  return Number.isFinite(weight) && weight >= 0 ? weight : null;
}

export default function ActiveWorkoutScreen() {
  const router = useRouter();
  const { workoutId: rawWorkoutId, routineId: rawRoutineId } =
    useLocalSearchParams<{ workoutId?: string | string[]; routineId?: string | string[] }>();
  const workoutId = Array.isArray(rawWorkoutId) ? rawWorkoutId[0] : rawWorkoutId ?? '';
  const routineId = Array.isArray(rawRoutineId) ? rawRoutineId[0] : rawRoutineId;
  const { database, isReady } = useDatabase();
  const timer = useRestTimer();
  const [exercises, setExercises] = useState<ActiveExercise[]>([]);
  const [history, setHistory] = useState<ExerciseHistory>(new Map());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reps, setReps] = useState('8');
  const [weight, setWeight] = useState('0');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadWorkout = useCallback(async () => {
    if (!database || !workoutId) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [workoutExerciseRows, exerciseHistory, routine] = await Promise.all([
        listWorkoutExercises(database, workoutId),
        getLastSetsByExercise(database, LOCAL_USER_ID, workoutId),
        routineId ? getRoutineWithDays(database, routineId) : Promise.resolve(null),
      ]);
      const routineByExercise = new Map<string, RoutineExercise>();
      for (const day of routine?.days ?? []) {
        for (const row of day.exercises) {
          routineByExercise.set(row.exerciseId, row);
        }
      }
      const loadedExercises = await Promise.all(
        workoutExerciseRows.map(async (workoutExercise): Promise<ActiveExercise> => {
          const [exercise, sets] = await Promise.all([
            getExercise(database, workoutExercise.exerciseId),
            listSetEntries(database, workoutExercise.id),
          ]);
          const routineSettings = routineByExercise.get(workoutExercise.exerciseId);
          return {
            workoutExercise,
            exercise,
            sets,
            targetSets: routineSettings?.targetSets ?? 3,
            restSecs: 90,
          };
        }),
      );
      setExercises(loadedExercises);
      setHistory(exerciseHistory);
      setSelectedId((current) =>
        loadedExercises.some((item) => item.workoutExercise.id === current)
          ? current
          : loadedExercises[0]?.workoutExercise.id ?? null,
      );
    } catch {
      setError('No se pudo cargar la sesión. Comprueba tus datos e inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  }, [database, routineId, workoutId]);

  useEffect(() => {
    if (isReady) {
      void loadWorkout();
    }
  }, [isReady, loadWorkout]);

  const selectedExercise = useMemo(
    () => exercises.find((item) => item.workoutExercise.id === selectedId) ?? null,
    [exercises, selectedId],
  );

  useEffect(() => {
    if (!selectedExercise) {
      return;
    }
    const nextSetNumber = selectedExercise.sets.length + 1;
    const defaults = getNextSetDefaults(
      history.get(selectedExercise.workoutExercise.exerciseId),
      nextSetNumber,
    );
    setReps(String(defaults.reps));
    setWeight(String(defaults.weightKg));
  }, [history, selectedExercise]);

  const elapsedSeconds = timer.elapsedSeconds;
  const recordedRestSeconds = timer.getElapsedSeconds();
  const secondsRemaining = selectedExercise
    ? Math.max(0, selectedExercise.restSecs - elapsedSeconds)
    : 0;
  const timerLabel =
    timer.isRunning && secondsRemaining > 0
      ? formatTime(secondsRemaining)
      : recordedRestSeconds === null
        ? formatTime(selectedExercise?.restSecs ?? 90)
        : formatTime(recordedRestSeconds);

  async function confirmSet(): Promise<void> {
    if (!database || !selectedExercise || saving) {
      return;
    }
    const repsValue = parseReps(reps);
    const weightValue = parseWeight(weight);
    if (repsValue === null || weightValue === null) {
      Alert.alert('Revisa la serie', 'Las repeticiones deben ser mayores que cero y el peso no puede ser negativo.');
      return;
    }

    setSaving(true);
    try {
      const actualRest = timer.getElapsedSeconds();
      const entry = await createSetEntry(database, {
        workoutExerciseId: selectedExercise.workoutExercise.id,
        setNumber: selectedExercise.sets.length + 1,
        reps: repsValue,
        weightKg: weightValue,
        restSecs: actualRest,
        completedAt: new Date().toISOString(),
      });
      setExercises((current) =>
        current.map((item) =>
          item.workoutExercise.id === selectedExercise.workoutExercise.id
            ? { ...item, sets: [...item.sets, entry] }
            : item,
        ),
      );
      const nextDefaults = getNextSetDefaults(
        history.get(selectedExercise.workoutExercise.exerciseId),
        selectedExercise.sets.length + 2,
      );
      setReps(String(nextDefaults.reps));
      setWeight(String(nextDefaults.weightKg));
      timer.start();
    } catch {
      Alert.alert('No se pudo guardar', 'Tu serie no se ha registrado. Inténtalo de nuevo.');
    } finally {
      setSaving(false);
    }
  }

  function endWorkout(): void {
    Alert.alert('Terminar entrenamiento', '¿Quieres guardar el final de esta sesión?', [
      { text: 'Seguir entrenando', style: 'cancel' },
      {
        text: 'Terminar',
        onPress: () => {
          if (!database) {
            return;
          }
          void finishWorkout(database, workoutId)
            .then(() => {
              timer.reset();
              router.replace('/');
            })
            .catch(() => Alert.alert('Error', 'No se pudo finalizar la sesión.'));
        },
      },
    ]);
  }

  if (!isReady || loading) {
    return (
      <AppScreen>
        <LoadingState label="Cargando entrenamiento…" />
      </AppScreen>
    );
  }

  if (error || exercises.length === 0) {
    return (
      <AppScreen>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backLabel}>‹  Volver</Text>
        </Pressable>
        <PageTitle eyebrow="SESIÓN ACTIVA" title="Entrenamiento" />
        <Text style={styles.errorText}>{error ?? 'Esta sesión no tiene ejercicios.'}</Text>
        <ActionButton label="Volver a rutinas" onPress={() => router.replace('/')} />
      </AppScreen>
    );
  }

  return (
    <AppScreen contentStyle={styles.screenContent}>
      <View style={styles.sessionTop}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backLabel}>‹  Salir</Text>
        </Pressable>
        <Text style={styles.liveLabel}>
          <Text style={styles.liveDot}>● </Text>ENTRENAMIENTO ACTIVO
        </Text>
      </View>

      <PageTitle
        title={selectedExercise?.exercise?.name ?? 'Tu entrenamiento'}
        subtitle={`${exercises.reduce((total, item) => total + item.sets.length, 0)} series completadas`}
      />

      <View style={styles.exerciseSelector}>
        {exercises.map((item, index) => {
          const selected = item.workoutExercise.id === selectedId;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              key={item.workoutExercise.id}
              onPress={() => setSelectedId(item.workoutExercise.id)}
              style={[styles.exerciseChip, selected && styles.exerciseChipSelected]}
            >
              <Text style={[styles.chipNumber, selected && styles.chipNumberSelected]}>
                {String(index + 1).padStart(2, '0')}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.chipName, selected && styles.chipNameSelected]}
              >
                {item.exercise?.name ?? 'Ejercicio'}
              </Text>
              {item.sets.length > 0 ? (
                <Text style={[styles.chipCount, selected && styles.chipCountSelected]}>
                  {item.sets.length}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <Card style={styles.timerCard}>
        <View style={styles.timerHeading}>
          <View>
            <Text style={styles.timerEyebrow}>
              {timer.isRunning ? 'DESCANSO EN CURSO' : 'DESCANSO'}
            </Text>
            <Text style={styles.timerCaption}>
              {timer.isRunning
                ? secondsRemaining > 0
                  ? `Meta ${formatTime(selectedExercise?.restSecs ?? 90)}`
                  : 'Meta cumplida · puedes continuar'
                : recordedRestSeconds === null
                  ? 'Se inicia al confirmar una serie'
                  : 'Descanso detenido · tiempo real registrado'}
            </Text>
          </View>
          {timer.isRunning ? (
            <Pressable onPress={timer.stop} style={styles.skipButton}>
              <Text style={styles.skipLabel}>Omitir</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={styles.timerRow}>
          <Text style={styles.timerValue}>{timerLabel}</Text>
          <View style={styles.timerBadge}>
            <Text style={styles.timerBadgeText}>
              {recordedRestSeconds !== null ? 'REAL' : `${selectedExercise?.restSecs ?? 90} s`}
            </Text>
          </View>
        </View>
        <View style={styles.timerTrack}>
          <View
            style={[
              styles.timerProgress,
              {
                width: `${timer.isRunning
                  ? Math.min(
                      100,
                      (elapsedSeconds / Math.max(1, selectedExercise?.restSecs ?? 90)) * 100,
                    )
                : 0}%` as `${number}%`,
              },
            ]}
          />
        </View>
      </Card>

      <View style={styles.setsHeader}>
        <Text style={styles.sectionTitle}>Series</Text>
        <Text style={styles.setsTarget}>
          {selectedExercise?.sets.length ?? 0} / {selectedExercise?.targetSets ?? 3}
        </Text>
      </View>
      {selectedExercise?.sets.length ? (
        <View style={styles.completedSets}>
          {selectedExercise.sets.map((set) => (
            <View key={set.id} style={styles.completedSet}>
              <Text style={styles.completedSetNumber}>S{set.setNumber}</Text>
              <Text style={styles.completedSetValue}>
                {set.weightKg} kg <Text style={styles.times}>×</Text> {set.reps}
              </Text>
              <Text style={styles.completedSetRest}>
                {set.restSecs === null ? '—' : `${set.restSecs}s`}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <Card style={styles.entryCard}>
        <Text style={styles.entryTitle}>
          Serie {(selectedExercise?.sets.length ?? 0) + 1}
          {selectedExercise && selectedExercise.sets.length >= selectedExercise.targetSets
            ? ' · extra'
            : ''}
        </Text>
        <View style={styles.inputRow}>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>PESO</Text>
            <View style={styles.numericInput}>
              <TextInput
                accessibilityLabel="Peso en kilogramos"
                keyboardType="decimal-pad"
                onChangeText={setWeight}
                selectTextOnFocus
                style={styles.inputValue}
                value={weight}
              />
              <Text style={styles.inputUnit}>kg</Text>
            </View>
          </View>
          <View style={styles.inputDivider} />
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>REPS</Text>
            <View style={styles.numericInput}>
              <TextInput
                accessibilityLabel="Repeticiones"
                keyboardType="number-pad"
                onChangeText={setReps}
                selectTextOnFocus
                style={styles.inputValue}
                value={reps}
              />
              <Text style={styles.inputUnit}>reps</Text>
            </View>
          </View>
        </View>
        <Text style={styles.prefillHint}>
          {history.has(selectedExercise?.workoutExercise.exerciseId ?? '')
            ? 'Valores de tu última sesión · ajusta si hace falta'
            : 'Ajusta el peso y las repeticiones de esta serie'}
        </Text>
        <ActionButton
          disabled={saving}
          label={saving ? 'Guardando serie…' : '✓  Confirmar serie'}
          onPress={() => void confirmSet()}
        />
      </Card>

      <ActionButton
        label="Finalizar entrenamiento"
        onPress={endWorkout}
        secondary
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    paddingBottom: 34,
  },
  sessionTop: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 7,
  },
  backLabel: {
    color: theme.colors.accentDark,
    fontSize: 14,
    fontWeight: '800',
  },
  liveLabel: {
    color: theme.colors.muted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  liveDot: {
    color: theme.colors.accentDark,
    fontSize: 10,
  },
  exerciseSelector: {
    gap: 8,
    marginBottom: 18,
  },
  exerciseChip: {
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  exerciseChipSelected: {
    backgroundColor: theme.colors.dark,
    borderColor: theme.colors.dark,
  },
  chipNumber: {
    color: theme.colors.muted,
    fontSize: 11,
    fontWeight: '900',
    width: 23,
  },
  chipNumberSelected: {
    color: theme.colors.accent,
  },
  chipName: {
    color: theme.colors.ink,
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
  },
  chipNameSelected: {
    color: '#FFFFFF',
  },
  chipCount: {
    color: theme.colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  chipCountSelected: {
    color: theme.colors.accent,
  },
  timerCard: {
    backgroundColor: theme.colors.dark,
    borderColor: theme.colors.dark,
    borderRadius: theme.radius.large,
    gap: 18,
    marginBottom: 24,
    padding: 20,
  },
  timerHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  timerEyebrow: {
    color: theme.colors.accent,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  timerCaption: {
    color: '#B5C0B4',
    fontSize: 12,
    marginTop: 4,
  },
  skipButton: {
    backgroundColor: theme.colors.darkMuted,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  skipLabel: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  timerRow: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: 12,
  },
  timerValue: {
    color: '#FFFFFF',
    fontSize: 52,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    letterSpacing: -2,
  },
  timerBadge: {
    backgroundColor: theme.colors.darkMuted,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  timerBadgeText: {
    color: theme.colors.accent,
    fontSize: 10,
    fontWeight: '900',
  },
  timerTrack: {
    backgroundColor: theme.colors.darkMuted,
    borderRadius: theme.radius.pill,
    height: 5,
    overflow: 'hidden',
  },
  timerProgress: {
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius.pill,
    height: '100%',
  },
  setsHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    color: theme.colors.ink,
    fontSize: 19,
    fontWeight: '900',
  },
  setsTarget: {
    color: theme.colors.muted,
    fontSize: 13,
    fontWeight: '800',
  },
  completedSets: {
    gap: 7,
    marginBottom: 12,
  },
  completedSet: {
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  completedSetNumber: {
    color: theme.colors.accentDark,
    fontSize: 12,
    fontWeight: '900',
    width: 37,
  },
  completedSetValue: {
    color: theme.colors.ink,
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
  },
  times: {
    color: theme.colors.muted,
    fontWeight: '500',
  },
  completedSetRest: {
    color: theme.colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  entryCard: {
    borderRadius: theme.radius.large,
    gap: 16,
    marginBottom: 16,
    padding: 18,
  },
  entryTitle: {
    color: theme.colors.ink,
    fontSize: 17,
    fontWeight: '900',
  },
  inputRow: {
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: 16,
    flexDirection: 'row',
    padding: 14,
  },
  inputGroup: {
    flex: 1,
    gap: 8,
  },
  inputLabel: {
    color: theme.colors.muted,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  numericInput: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: 5,
  },
  inputValue: {
    color: theme.colors.ink,
    fontSize: 25,
    fontWeight: '900',
    minWidth: 46,
    padding: 0,
  },
  inputUnit: {
    color: theme.colors.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  inputDivider: {
    backgroundColor: theme.colors.border,
    height: 48,
    marginHorizontal: 12,
    width: 1,
  },
  prefillHint: {
    color: theme.colors.muted,
    fontSize: 12,
    lineHeight: 17,
  },
  errorText: {
    color: theme.colors.danger,
    fontSize: 14,
    marginBottom: 18,
  },
});
