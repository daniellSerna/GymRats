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
    'SELECT * FROM "Exercise" ORDER BY zone, muscle, name',
  );
  return rows.map(mapExercise);
}

export async function listExercisesByZone(
  database: SQLiteDatabase,
  zone: string,
): Promise<Exercise[]> {
  const rows = await database.getAllAsync<ExerciseRow>(
    'SELECT * FROM "Exercise" WHERE zone = ? ORDER BY muscle, name',
    zone,
  );
  return rows.map(mapExercise);
}

export async function searchExercisesByName(
  database: SQLiteDatabase,
  query: string,
): Promise<Exercise[]> {
  const normalized = `%${query.trim()}%`;
  const rows = await database.getAllAsync<ExerciseRow>(
    `SELECT * FROM "Exercise"
     WHERE name LIKE ? COLLATE NOCASE
     ORDER BY zone, muscle, name`,
    normalized,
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
  input: { name: string; zone: string; muscle: string; muscleGroup?: string; ownerId?: string | null },
): Promise<Exercise> {
  const zone = input.zone.trim();
  const muscle = input.muscle.trim();
  const exercise: Exercise = {
    id: createClientId(),
    name: input.name.trim(),
    zone,
    muscle,
    muscleGroup: (input.muscleGroup ?? muscle).trim(),
    isCustom: true,
    ownerId: input.ownerId ?? null,
    updatedAt: nowIso(),
  };
  await database.runAsync(
    `INSERT INTO "Exercise" (id, name, zone, muscle, muscleGroup, isCustom, ownerId, updatedAt)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
    exercise.id,
    exercise.name,
    exercise.zone,
    exercise.muscle,
    exercise.muscleGroup,
    exercise.ownerId,
    exercise.updatedAt,
  );
  return exercise;
}

export async function updateExercise(
  database: SQLiteDatabase,
  input: Pick<Exercise, 'id' | 'name' | 'zone' | 'muscle' | 'muscleGroup'>,
): Promise<void> {
  await database.runAsync(
    `UPDATE "Exercise"
     SET name = ?, zone = ?, muscle = ?, muscleGroup = ?, updatedAt = ?
     WHERE id = ? AND isCustom = 1`,
    input.name.trim(),
    input.zone.trim(),
    input.muscle.trim(),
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
