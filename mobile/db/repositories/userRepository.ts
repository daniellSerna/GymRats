import type { SQLiteDatabase } from 'expo-sqlite';
import type { UserProfile } from '../types';
import { createClientId, nowIso } from './ids';

interface UserRow {
  id: string;
  name: string;
  email: string | null;
  weightKg: number | null;
  heightCm: number | null;
  updatedAt: string;
}

function mapUser(row: UserRow): UserProfile {
  return {
    id: row.id,
    name: row.name,
    email: row.email ?? null,
    weightKg: row.weightKg ?? null,
    heightCm: row.heightCm ?? null,
    updatedAt: row.updatedAt,
  };
}

export async function getLocalUser(
  database: SQLiteDatabase,
  id: string,
): Promise<UserProfile | null> {
  const row = await database.getFirstAsync<UserRow>(
    'SELECT id, name, email, weightKg, heightCm, updatedAt FROM "User" WHERE id = ?',
    id,
  );
  return row ? mapUser(row) : null;
}

export async function createLocalUser(
  database: SQLiteDatabase,
  input: { id?: string; name: string; weightKg?: number | null; heightCm?: number | null; email?: string | null },
): Promise<UserProfile> {
  const user: UserProfile = {
    id: input.id ?? createClientId(),
    name: input.name.trim(),
    email: input.email ?? null,
    weightKg: input.weightKg ?? null,
    heightCm: input.heightCm ?? null,
    updatedAt: nowIso(),
  };

  await database.runAsync(
    `INSERT INTO "User" (id, name, email, weightKg, heightCm, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       email = excluded.email,
       weightKg = excluded.weightKg,
       heightCm = excluded.heightCm,
       updatedAt = excluded.updatedAt`,
    user.id,
    user.name,
    user.email,
    user.weightKg,
    user.heightCm,
    user.updatedAt,
  );

  return user;
}

export async function upsertLocalUser(
  database: SQLiteDatabase,
  input: { id: string; name: string; weightKg?: number | null; heightCm?: number | null; email?: string | null },
): Promise<UserProfile> {
  return createLocalUser(database, input);
}
