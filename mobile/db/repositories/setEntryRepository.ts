import type { SQLiteDatabase } from 'expo-sqlite';
import type { SetEntry } from '../types';
import { createClientId, nowIso } from './ids';

export async function listSetEntries(
  database: SQLiteDatabase,
  workoutExerciseId: string,
): Promise<SetEntry[]> {
  return database.getAllAsync<SetEntry>(
    'SELECT * FROM "SetEntry" WHERE workoutExerciseId = ? ORDER BY setNumber',
    workoutExerciseId,
  );
}

export async function createSetEntry(
  database: SQLiteDatabase,
  input: {
    workoutExerciseId: string;
    setNumber: number;
    reps: number;
    weightKg: number;
    restSecs?: number | null;
    completedAt?: string;
  },
): Promise<SetEntry> {
  const entry: SetEntry = {
    id: createClientId(),
    workoutExerciseId: input.workoutExerciseId,
    setNumber: input.setNumber,
    reps: input.reps,
    weightKg: input.weightKg,
    restSecs: input.restSecs ?? null,
    completedAt: input.completedAt ?? nowIso(),
    updatedAt: nowIso(),
  };
  await database.runAsync(
    `INSERT INTO "SetEntry"
      (id, workoutExerciseId, setNumber, reps, weightKg, restSecs, completedAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    entry.id,
    entry.workoutExerciseId,
    entry.setNumber,
    entry.reps,
    entry.weightKg,
    entry.restSecs,
    entry.completedAt,
    entry.updatedAt,
  );
  return entry;
}

export async function updateSetEntry(
  database: SQLiteDatabase,
  input: Pick<SetEntry, 'id' | 'setNumber' | 'reps' | 'weightKg' | 'restSecs'>,
): Promise<void> {
  await database.runAsync(
    `UPDATE "SetEntry"
     SET setNumber = ?, reps = ?, weightKg = ?, restSecs = ?, updatedAt = ?
     WHERE id = ?`,
    input.setNumber,
    input.reps,
    input.weightKg,
    input.restSecs,
    nowIso(),
    input.id,
  );
}

export async function deleteSetEntry(database: SQLiteDatabase, id: string): Promise<void> {
  await database.runAsync('DELETE FROM "SetEntry" WHERE id = ?', id);
}
