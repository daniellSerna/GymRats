import type { SQLiteDatabase } from 'expo-sqlite';
import type { Exercise } from '../types';
import { createClientId, nowIso } from './ids';

interface ExerciseRow extends Omit<Exercise, 'isCustom'> {
  isCustom: number;
}

function mapExercise(row: ExerciseRow): Exercise {
  return { ...row, isCustom: row.isCustom === 1 };
}

export async function listExercises(database: SQLiteDatabase): Promise<Exercise[]> {
  const rows = await database.getAllAsync<ExerciseRow>(
    'SELECT * FROM "Exercise" ORDER BY muscleGroup, name',
  );
  return rows.map(mapExercise);
}

export async function getExercise(
  database: SQLiteDatabase,
  id: string,
): Promise<Exercise | null> {
  const row = await database.getFirstAsync<ExerciseRow>(
    'SELECT * FROM "Exercise" WHERE id = ?',
    id,
  );
  return row ? mapExercise(row) : null;
}

export async function createExercise(
  database: SQLiteDatabase,
  input: { name: string; muscleGroup: string; ownerId?: string | null },
): Promise<Exercise> {
  const exercise: Exercise = {
    id: createClientId(),
    name: input.name.trim(),
    muscleGroup: input.muscleGroup.trim(),
    isCustom: true,
    ownerId: input.ownerId ?? null,
    updatedAt: nowIso(),
  };
  await database.runAsync(
    `INSERT INTO "Exercise" (id, name, muscleGroup, isCustom, ownerId, updatedAt)
     VALUES (?, ?, ?, 1, ?, ?)`,
    exercise.id,
    exercise.name,
    exercise.muscleGroup,
    exercise.ownerId,
    exercise.updatedAt,
  );
  return exercise;
}

export async function updateExercise(
  database: SQLiteDatabase,
  input: Pick<Exercise, 'id' | 'name' | 'muscleGroup'>,
): Promise<void> {
  await database.runAsync(
    `UPDATE "Exercise"
     SET name = ?, muscleGroup = ?, updatedAt = ?
     WHERE id = ? AND isCustom = 1`,
    input.name.trim(),
    input.muscleGroup.trim(),
    nowIso(),
    input.id,
  );
}

export async function deleteExercise(database: SQLiteDatabase, id: string): Promise<void> {
  await database.runAsync(
    'DELETE FROM "Exercise" WHERE id = ? AND isCustom = 1',
    id,
  );
}
