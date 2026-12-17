import type { SQLiteDatabase } from 'expo-sqlite';
import type { Workout, WorkoutExercise } from '../types';
import { createClientId, nowIso } from './ids';

export async function listWorkouts(
  database: SQLiteDatabase,
  userId: string,
): Promise<Workout[]> {
  return database.getAllAsync<Workout>(
    'SELECT * FROM "Workout" WHERE userId = ? ORDER BY startedAt DESC',
    userId,
  );
}

export async function createWorkout(
  database: SQLiteDatabase,
  input: { userId: string; routineDayId?: string | null; startedAt?: string; restTargetSecs?: number | null },
): Promise<Workout> {
  const workout: Workout = {
    id: createClientId(),
    userId: input.userId,
    routineDayId: input.routineDayId ?? null,
    startedAt: input.startedAt ?? nowIso(),
    endedAt: null,
    restTargetSecs: input.restTargetSecs ?? null,
    updatedAt: nowIso(),
  };
  await database.runAsync(
    `INSERT INTO "Workout" (id, userId, routineDayId, startedAt, endedAt, restTargetSecs, updatedAt)
     VALUES (?, ?, ?, ?, NULL, ?, ?)`,
    workout.id,
    workout.userId,
    workout.routineDayId,
    workout.startedAt,
    workout.restTargetSecs,
    workout.updatedAt,
  );
  return workout;
}

export async function finishWorkout(
  database: SQLiteDatabase,
  id: string,
  endedAt = nowIso(),
): Promise<void> {
  await database.runAsync(
    'UPDATE "Workout" SET endedAt = ?, updatedAt = ? WHERE id = ?',
    endedAt,
    nowIso(),
    id,
  );
}

export async function addWorkoutExercise(
  database: SQLiteDatabase,
  input: { workoutId: string; exerciseId: string; order: number },
): Promise<WorkoutExercise> {
  const entry: WorkoutExercise = {
    id: createClientId(),
    workoutId: input.workoutId,
    exerciseId: input.exerciseId,
    order: input.order,
    updatedAt: nowIso(),
  };
  await database.runAsync(
    `INSERT INTO "WorkoutExercise" (id, workoutId, exerciseId, "order", updatedAt)
     VALUES (?, ?, ?, ?, ?)`,
    entry.id,
    entry.workoutId,
    entry.exerciseId,
    entry.order,
    entry.updatedAt,
  );
  return entry;
}

export async function listWorkoutExercises(
  database: SQLiteDatabase,
  workoutId: string,
): Promise<WorkoutExercise[]> {
  return database.getAllAsync<WorkoutExercise>(
    'SELECT * FROM "WorkoutExercise" WHERE workoutId = ? ORDER BY "order", id',
    workoutId,
  );
}
