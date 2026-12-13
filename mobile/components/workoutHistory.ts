import type { SQLiteDatabase } from '../db/database';
import { listSetEntries } from '../db/repositories/setEntryRepository';
import {
  listWorkouts,
  listWorkoutExercises,
} from '../db/repositories/workoutRepository';

export interface PreviousSet {
  reps: number;
  weightKg: number;
}

export type ExerciseHistory = Map<string, Map<number, PreviousSet>>;

export async function getLastSetsByExercise(
  database: SQLiteDatabase,
  userId: string,
  excludedWorkoutId: string,
): Promise<ExerciseHistory> {
  const workouts = await listWorkouts(database, userId);
  const history: ExerciseHistory = new Map();

  for (const workout of workouts) {
    if (workout.id === excludedWorkoutId) {
      continue;
    }
    const workoutExercises = await listWorkoutExercises(database, workout.id);
    for (const workoutExercise of workoutExercises) {
      if (history.has(workoutExercise.exerciseId)) {
        continue;
      }
      const entries = await listSetEntries(database, workoutExercise.id);
      if (entries.length === 0) {
        continue;
      }
      const exerciseSets = new Map<number, PreviousSet>();
      for (const entry of entries) {
        exerciseSets.set(entry.setNumber, {
          reps: entry.reps,
          weightKg: entry.weightKg,
        });
      }
      history.set(workoutExercise.exerciseId, exerciseSets);
    }
  }

  return history;
}

export function getNextSetDefaults(
  previousSets: Map<number, PreviousSet> | undefined,
  nextSetNumber: number,
): PreviousSet {
  const matchingSet = previousSets?.get(nextSetNumber);
  if (matchingSet) {
    return matchingSet;
  }
  if (previousSets && previousSets.size > 0) {
    const lastSetNumber = Math.max(...previousSets.keys());
    const lastSet = previousSets.get(lastSetNumber);
    if (lastSet) {
      return lastSet;
    }
  }
  return { reps: 8, weightKg: 0 };
}
