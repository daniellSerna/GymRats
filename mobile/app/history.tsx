import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  listWorkouts,
  listWorkoutExercises,
} from '../db/repositories/workoutRepository';
import { getExercise } from '../db/repositories/exerciseRepository';
import { listSetEntries } from '../db/repositories/setEntryRepository';
import type { SetEntry, Workout } from '../db/types';
import { BottomNavigation, Card, LoadingState, PageTitle, AppScreen, EmptyState } from '../components/ui';
import { useDatabase, LOCAL_USER_ID } from '../components/DatabaseProvider';
import { theme } from '../components/theme';

interface HistoryExercise {
  name: string;
  sets: SetEntry[];
}

interface HistoryWorkout {
  workout: Workout;
  exercises: HistoryExercise[];
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function formatDuration(startedAt: string, endedAt: string | null): string {
  if (!endedAt) {
    return 'En curso';
  }
  const seconds = Math.max(
    0,
    Math.floor((new Date(endedAt).getTime() - new Date(startedAt).getTime()) / 1000),
  );
  const minutes = Math.floor(seconds / 60);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export default function HistoryScreen() {
  const router = useRouter();
  const { database, isReady } = useDatabase();
  const [history, setHistory] = useState<HistoryWorkout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    if (!database) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const workouts = await listWorkouts(database, LOCAL_USER_ID);
      const summaries = await Promise.all(
        workouts.map(async (workout): Promise<HistoryWorkout> => {
          const workoutExercises = await listWorkoutExercises(database, workout.id);
          const exercises = await Promise.all(
            workoutExercises.map(async (workoutExercise) => {
              const [exercise, sets] = await Promise.all([
                getExercise(database, workoutExercise.exerciseId),
                listSetEntries(database, workoutExercise.id),
              ]);
              return { name: exercise?.name ?? 'Ejercicio', sets };
            }),
          );
          return { workout, exercises };
        }),
      );
      setHistory(summaries);
    } catch {
      setError('No se pudieron cargar los entrenamientos.');
    } finally {
      setLoading(false);
    }
  }, [database]);

  useFocusEffect(
    useCallback(() => {
      if (isReady) {
        void loadHistory();
      }
    }, [isReady, loadHistory]),
  );

  return (
    <>
      <AppScreen>
        <PageTitle
          eyebrow="TUS SESIONES"
          title="Entrenamiento"
          subtitle="Consulta tus sesiones y continúa la que sigue en curso."
        />
        {!isReady || loading ? <LoadingState label="Cargando entrenamientos…" /> : null}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        {isReady && !loading && history.length === 0 ? (
          <EmptyState
            title="Aún no hay entrenamientos"
            message="Tus sesiones aparecerán aquí con sus ejercicios, series y pesos."
          />
        ) : null}
        {history.map(({ workout, exercises }) => {
          const setCount = exercises.reduce((total, exercise) => total + exercise.sets.length, 0);
          const isActive = workout.endedAt === null;
          return (
            <Card key={workout.id} style={styles.workoutCard}>
              <View style={styles.workoutHeader}>
                <View style={styles.workoutDateGroup}>
                  <Text style={styles.workoutDate}>{formatDate(workout.startedAt)}</Text>
                  <Text style={styles.workoutSummary}>
                    {exercises.length} {exercises.length === 1 ? 'ejercicio' : 'ejercicios'}
                    {'  ·  '}
                    {setCount} {setCount === 1 ? 'serie' : 'series'}
                  </Text>
                </View>
                <View style={[styles.durationBadge, isActive && styles.activeBadge]}>
                  <Text style={[styles.durationText, isActive && styles.activeText]}>
                    {formatDuration(workout.startedAt, workout.endedAt)}
                  </Text>
                </View>
              </View>
              <View style={styles.divider} />
              {exercises.map((exercise, index) => (
                <View key={`${workout.id}-${index}`} style={styles.exerciseHistory}>
                  <View style={styles.exerciseTitleRow}>
                    <Text style={styles.exerciseName}>{exercise.name}</Text>
                    <Text style={styles.exerciseSetCount}>
                      {exercise.sets.length} {exercise.sets.length === 1 ? 'serie' : 'series'}
                    </Text>
                  </View>
                  {exercise.sets.length > 0 ? (
                    <Text style={styles.setSummary} numberOfLines={2}>
                      {exercise.sets
                        .map((set) => `${set.weightKg} kg × ${set.reps}`)
                        .join('   ·   ')}
                    </Text>
                  ) : (
                    <Text style={styles.setSummary}>Sin series registradas</Text>
                  )}
                </View>
              ))}
              {isActive ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({
                      pathname: '/session/[workoutId]',
                      params: { workoutId: workout.id },
                    })
                  }
                  style={styles.resumeButton}
                >
                  <Text style={styles.resumeLabel}>Continuar sesión  →</Text>
                </Pressable>
              ) : null}
            </Card>
          );
        })}
      </AppScreen>
      <BottomNavigation active="training" />
    </>
  );
}

const styles = StyleSheet.create({
  workoutCard: {
    gap: 14,
    marginBottom: 14,
    padding: 16,
  },
  workoutHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
  },
  workoutDateGroup: {
    flex: 1,
    gap: 5,
  },
  workoutDate: {
    color: theme.colors.ink,
    fontSize: 15,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  workoutSummary: {
    color: theme.colors.muted,
    fontSize: 12,
    fontFamily: theme.fontFamily.regular,
  },
  durationBadge: {
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  durationText: {
    color: theme.colors.muted,
    fontSize: 11,
    fontFamily: theme.fontFamily.regular,
    fontWeight: '800',
  },
  activeBadge: {
    backgroundColor: theme.colors.accent,
  },
  activeText: {
    color: theme.colors.accentDark,
  },
  divider: {
    backgroundColor: theme.colors.border,
    height: StyleSheet.hairlineWidth,
  },
  exerciseHistory: {
    gap: 5,
  },
  exerciseTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  exerciseName: {
    color: theme.colors.ink,
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
  },
  exerciseSetCount: {
    color: theme.colors.muted,
    fontSize: 11,
    fontFamily: theme.fontFamily.regular,
  },
  setSummary: {
    color: theme.colors.muted,
    fontSize: 12,
    fontFamily: theme.fontFamily.regular,
    lineHeight: 18,
  },
  resumeButton: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.dark,
    borderRadius: theme.radius.pill,
    marginTop: 2,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  resumeLabel: {
    color: theme.colors.accent,
    fontSize: 12,
    fontFamily: theme.fontFamily.regular,
    fontWeight: '800',
  },
  errorText: {
    color: theme.colors.danger,
    marginBottom: 15,
  },
});
