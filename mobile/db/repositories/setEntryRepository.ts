import type { SQLiteDatabase } from 'expo-sqlite';
import type { SetEntry } from '../types';
import { createClientId, nowIso } from './ids';

interface SetEntryRow extends Omit<SetEntry, 'isCompleted'> {
  isCompleted: number;
}

function mapSetEntry(row: SetEntryRow): SetEntry {
  return { ...row, isCompleted: row.isCompleted === 1 };
}

export async function listSetEntries(
  database: SQLiteDatabase,
  workoutExerciseId: string,
): Promise<SetEntry[]> {
  const rows = await database.getAllAsync<SetEntryRow>(
    'SELECT * FROM "SetEntry" WHERE workoutExerciseId = ? ORDER BY setNumber',
    workoutExerciseId,
  );
  return rows.map(mapSetEntry);
}

export async function createSetEntry(
  database: SQLiteDatabase,
  input: {
    workoutExerciseId: string;
    setNumber: number;
    reps: number;
    weightKg: number;
    restSecs?: number | null;
    isCompleted?: boolean;
    completedAt?: string | null;
  },
): Promise<SetEntry> {
  const entry: SetEntry = {
    id: createClientId(),
    workoutExerciseId: input.workoutExerciseId,
    setNumber: input.setNumber,
    reps: input.reps,
    weightKg: input.weightKg,
    restSecs: input.restSecs ?? null,
    isCompleted: input.isCompleted ?? false,
    completedAt: input.completedAt ?? null,
    updatedAt: nowIso(),
  };
  await database.runAsync(
    `INSERT INTO "SetEntry"
      (id, workoutExerciseId, setNumber, reps, weightKg, restSecs, isCompleted, completedAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    entry.id,
    entry.workoutExerciseId,
    entry.setNumber,
    entry.reps,
    entry.weightKg,
    entry.restSecs,
    entry.isCompleted ? 1 : 0,
    entry.completedAt,
    entry.updatedAt,
  );
  return entry;
}

export async function markSetEntryCompleted(
  database: SQLiteDatabase,
  input: { id: string; reps: number; weightKg: number; restSecs?: number | null; completedAt?: string },
): Promise<void> {
  await database.runAsync(
    `UPDATE "SetEntry"
     SET reps = ?, weightKg = ?, restSecs = ?, isCompleted = 1, completedAt = ?, updatedAt = ?
     WHERE id = ?`,
    input.reps,
    input.weightKg,
    input.restSecs ?? null,
    input.completedAt ?? nowIso(),
    nowIso(),
    input.id,
  );
}

export async function updateSetEntry(
  database: SQLiteDatabase,
  input: Pick<SetEntry, 'id' | 'setNumber' | 'reps' | 'weightKg' | 'restSecs' | 'isCompleted' | 'completedAt'>,
): Promise<void> {
  await database.runAsync(
    `UPDATE "SetEntry"
     SET setNumber = ?, reps = ?, weightKg = ?, restSecs = ?, isCompleted = ?, completedAt = ?, updatedAt = ?
     WHERE id = ?`,
    input.setNumber,
    input.reps,
    input.weightKg,
    input.restSecs,
    input.isCompleted ? 1 : 0,
    input.completedAt,
    nowIso(),
    input.id,
  );
}

export async function deleteSetEntry(database: SQLiteDatabase, id: string): Promise<void> {
  await database.runAsync('DELETE FROM "SetEntry" WHERE id = ?', id);
}
