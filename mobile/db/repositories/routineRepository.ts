import type { SQLiteDatabase } from 'expo-sqlite';
import type { Routine, RoutineExercise } from '../types';
import { createClientId, nowIso } from './ids';

export async function listRoutines(
  database: SQLiteDatabase,
  userId: string,
): Promise<Routine[]> {
  return database.getAllAsync<Routine>(
    'SELECT * FROM "Routine" WHERE userId = ? ORDER BY name',
    userId,
  );
}

export async function createRoutine(
  database: SQLiteDatabase,
  input: { name: string; userId: string },
): Promise<Routine> {
  const routine: Routine = {
    id: createClientId(),
    name: input.name.trim(),
    userId: input.userId,
    updatedAt: nowIso(),
  };
  await database.runAsync(
    'INSERT INTO "Routine" (id, name, userId, updatedAt) VALUES (?, ?, ?, ?)',
    routine.id,
    routine.name,
    routine.userId,
    routine.updatedAt,
  );
  return routine;
}

export async function addRoutineExercise(
  database: SQLiteDatabase,
  input: {
    routineId: string;
    exerciseId: string;
    order: number;
    targetSets?: number | null;
    restSecs?: number | null;
  },
): Promise<RoutineExercise> {
  const entry: RoutineExercise = {
    id: createClientId(),
    routineId: input.routineId,
    exerciseId: input.exerciseId,
    order: input.order,
    targetSets: input.targetSets ?? null,
    restSecs: input.restSecs ?? null,
    updatedAt: nowIso(),
  };
  await database.runAsync(
    `INSERT INTO "RoutineExercise"
      (id, routineId, exerciseId, "order", targetSets, restSecs, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    entry.id,
    entry.routineId,
    entry.exerciseId,
    entry.order,
    entry.targetSets,
    entry.restSecs,
    entry.updatedAt,
  );
  return entry;
}

export async function listRoutineExercises(
  database: SQLiteDatabase,
  routineId: string,
): Promise<RoutineExercise[]> {
  return database.getAllAsync<RoutineExercise>(
    'SELECT * FROM "RoutineExercise" WHERE routineId = ? ORDER BY "order", id',
    routineId,
  );
}

export async function deleteRoutine(database: SQLiteDatabase, id: string): Promise<void> {
  await database.runAsync('DELETE FROM "Routine" WHERE id = ?', id);
}
