import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { listExercises } from '../db/repositories/exerciseRepository';
import {
  listRoutineExercises,
  listRoutines,
} from '../db/repositories/routineRepository';
import {
  addWorkoutExercise,
  createWorkout,
  listWorkouts,
} from '../db/repositories/workoutRepository';
import { BottomNavigation, Card, EmptyState, LoadingState, PageTitle, AppScreen, ActionButton } from '../components/ui';
import { useDatabase, LOCAL_USER_ID } from '../components/DatabaseProvider';
import { theme } from '../components/theme';
import type { Routine } from '../db/types';

interface RoutineSummary {
  routine: Routine;
  exerciseNames: string[];
  exerciseCount: number;
}

export default function RoutinesScreen() {
  const router = useRouter();
  const { database, isReady, error } = useDatabase();
  const [routines, setRoutines] = useState<RoutineSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [startingId, setStartingId] = useState<string | null>(null);
  const [activeWorkoutId, setActiveWorkoutId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadRoutines = useCallback(async () => {
    if (!database) {
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const [routineRows, workouts, exercises] = await Promise.all([
        listRoutines(database, LOCAL_USER_ID),
        listWorkouts(database, LOCAL_USER_ID),
        listExercises(database),
      ]);
      const exerciseById = new Map<string, (typeof exercises)[number]>();
      for (const exercise of exercises) {
        exerciseById.set(exercise.id, exercise);
      }
      const summaries = await Promise.all(
        routineRows.map(async (routine): Promise<RoutineSummary> => {
          const routineExercises = await listRoutineExercises(database, routine.id);
          const exerciseNames = routineExercises
            .map((item) => exerciseById.get(item.exerciseId)?.name)
            .filter((name): name is string => Boolean(name));
          return { routine, exerciseNames, exerciseCount: routineExercises.length };
        }),
      );
      setRoutines(summaries);
      setActiveWorkoutId(workouts.find((workout) => workout.endedAt === null)?.id ?? null);
    } catch {
      setLoadError('No se pudieron cargar las rutinas.');
    } finally {
      setLoading(false);
    }
  }, [database]);

  useFocusEffect(
    useCallback(() => {
      if (isReady) {
        void loadRoutines();
      }
    }, [isReady, loadRoutines]),
  );

  async function startRoutine(routine: Routine): Promise<void> {
    if (!database || startingId) {
      return;
    }
    setStartingId(routine.id);
    try {
      const routineExercises = await listRoutineExercises(database, routine.id);
      if (routineExercises.length === 0) {
        return;
      }
      const workout = await createWorkout(database, { userId: LOCAL_USER_ID });
      for (const [index, item] of routineExercises.entries()) {
        await addWorkoutExercise(database, {
          workoutId: workout.id,
          exerciseId: item.exerciseId,
          order: index,
        });
      }
      router.push({
        pathname: '/session/[workoutId]',
        params: { workoutId: workout.id, routineId: routine.id },
      });
    } catch {
      setLoadError('No se pudo iniciar el entrenamiento.');
    } finally {
      setStartingId(null);
    }
  }

  function resumeWorkout(workoutId: string): void {
    router.push({ pathname: '/session/[workoutId]', params: { workoutId } });
  }

  if (error) {
    return (
      <AppScreen>
        <PageTitle eyebrow="GYMRATS" title="Rutinas" />
        <Text style={styles.errorText}>{error}</Text>
      </AppScreen>
    );
  }

  return (
    <>
      <AppScreen>
        <View style={styles.topRow}>
          <View style={styles.brandMark}>
            <Text style={styles.brandMarkText}>G</Text>
          </View>
          <Text style={styles.brandText}>GYMRATS</Text>
          <View style={styles.topSpacer} />
          <Text style={styles.localBadge}>LOCAL</Text>
        </View>

        <PageTitle
          eyebrow="TU ENTRENAMIENTO"
          title="Rutinas"
          subtitle="Elige tu plan y registra cada serie sin perder el ritmo."
        />

        {activeWorkoutId ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void resumeWorkout(activeWorkoutId)}
            style={styles.resumeBanner}
          >
            <View style={styles.resumeDot} />
            <View style={styles.resumeText}>
              <Text style={styles.resumeTitle}>Tienes una sesión en curso</Text>
              <Text style={styles.resumeSubtitle}>Continúa donde lo dejaste</Text>
            </View>
            <Text style={styles.resumeArrow}>›</Text>
          </Pressable>
        ) : null}

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Tus planes</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/routine/new')}
            style={styles.addButton}
          >
            <Text style={styles.addButtonText}>＋ Crear</Text>
          </Pressable>
        </View>

        {!isReady || loading ? <LoadingState label="Preparando tus rutinas…" /> : null}
        {loadError ? <Text style={styles.errorText}>{loadError}</Text> : null}
        {isReady && !loading && routines.length === 0 ? (
          <EmptyState
            title="Empieza con una rutina"
            message="Añade tus ejercicios favoritos y tendrás tu entrenamiento listo para el próximo día de gym."
            action={
              <ActionButton
                label="Crear mi primera rutina"
                onPress={() => router.push('/routine/new')}
              />
            }
          />
        ) : null}

        {routines.map(({ routine, exerciseNames, exerciseCount }) => (
          <Card key={routine.id} style={styles.routineCard}>
            <View style={styles.routineTopLine}>
              <View style={styles.routineGlyph}>
                <Text style={styles.routineGlyphText}>{routine.name.slice(0, 1).toUpperCase()}</Text>
              </View>
              <View style={styles.routineMeta}>
                <Text style={styles.routineName}>{routine.name}</Text>
                <Text style={styles.routineCount}>
                  {exerciseCount} {exerciseCount === 1 ? 'ejercicio' : 'ejercicios'}
                </Text>
              </View>
              <Text style={styles.routineChevron}>↗</Text>
            </View>
            <Text numberOfLines={2} style={styles.exercisePreview}>
              {exerciseNames.join('  ·  ') || 'Sin ejercicios añadidos'}
            </Text>
            <ActionButton
              compact
              disabled={exerciseCount === 0 || startingId !== null || activeWorkoutId !== null}
              label={
                startingId === routine.id
                  ? 'Preparando…'
                  : activeWorkoutId
                    ? 'Continúa tu sesión actual'
                    : 'Iniciar entrenamiento'
              }
              onPress={() => void startRoutine(routine)}
            />
          </Card>
        ))}
      </AppScreen>
      <BottomNavigation active="routines" />
    </>
  );
}

const styles = StyleSheet.create({
  topRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 9,
    marginBottom: 28,
  },
  brandMark: {
    alignItems: 'center',
    backgroundColor: theme.colors.accent,
    borderRadius: 10,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  brandMarkText: {
    color: theme.colors.ink,
    fontSize: 18,
    fontWeight: '900',
  },
  brandText: {
    color: theme.colors.ink,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  topSpacer: {
    flex: 1,
  },
  localBadge: {
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radius.pill,
    color: theme.colors.muted,
    fontSize: 10,
    fontWeight: '800',
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  resumeBanner: {
    alignItems: 'center',
    backgroundColor: theme.colors.dark,
    borderRadius: theme.radius.medium,
    flexDirection: 'row',
    gap: 12,
    marginBottom: 26,
    padding: 16,
  },
  resumeDot: {
    backgroundColor: theme.colors.accent,
    borderRadius: 8,
    height: 9,
    width: 9,
  },
  resumeText: {
    flex: 1,
    gap: 3,
  },
  resumeTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  resumeSubtitle: {
    color: '#B5C0B4',
    fontSize: 12,
  },
  resumeArrow: {
    color: theme.colors.accent,
    fontSize: 26,
    fontWeight: '600',
  },
  sectionHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionTitle: {
    color: theme.colors.ink,
    fontSize: 19,
    fontWeight: '800',
  },
  addButton: {
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 15,
    paddingVertical: 9,
  },
  addButtonText: {
    color: theme.colors.ink,
    fontSize: 13,
    fontWeight: '800',
  },
  routineCard: {
    gap: 15,
    marginBottom: 14,
  },
  routineTopLine: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  routineGlyph: {
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: 14,
    height: 46,
    justifyContent: 'center',
    width: 46,
  },
  routineGlyphText: {
    color: theme.colors.accentDark,
    fontSize: 19,
    fontWeight: '900',
  },
  routineMeta: {
    flex: 1,
    gap: 4,
  },
  routineName: {
    color: theme.colors.ink,
    fontSize: 17,
    fontWeight: '800',
  },
  routineCount: {
    color: theme.colors.muted,
    fontSize: 12,
  },
  routineChevron: {
    color: theme.colors.muted,
    fontSize: 20,
  },
  exercisePreview: {
    color: theme.colors.muted,
    fontSize: 13,
    lineHeight: 19,
    minHeight: 19,
  },
  errorText: {
    color: theme.colors.danger,
    fontSize: 15,
  },
});
