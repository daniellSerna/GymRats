import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { CATALOG_VERSION, EXERCISE_SEED } from './seed/exercises.seed';
import { nowIso } from './repositories/ids';

export type { SQLiteDatabase };

const INITIAL_SCHEMA = `
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS "User" (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  email TEXT,
  weightKg REAL CHECK (weightKg IS NULL OR weightKg >= 0),
  heightCm REAL CHECK (heightCm IS NULL OR heightCm >= 0),
  updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS "Exercise" (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  zone TEXT NOT NULL DEFAULT '',
  muscle TEXT NOT NULL DEFAULT '',
  muscleGroup TEXT NOT NULL,
  isCustom INTEGER NOT NULL DEFAULT 0 CHECK (isCustom IN (0, 1)),
  ownerId TEXT REFERENCES "User"(id) ON DELETE SET NULL,
  updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS "Routine" (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  userId TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS "RoutineDay" (
  id TEXT PRIMARY KEY NOT NULL,
  routineId TEXT NOT NULL REFERENCES "Routine"(id) ON DELETE CASCADE,
  weekday INTEGER NOT NULL CHECK (weekday >= 1 AND weekday <= 7),
  updatedAt TEXT NOT NULL,
  UNIQUE (routineId, weekday)
);
CREATE TABLE IF NOT EXISTS "RoutineExercise" (
  id TEXT PRIMARY KEY NOT NULL,
  routineDayId TEXT NOT NULL REFERENCES "RoutineDay"(id) ON DELETE CASCADE,
  exerciseId TEXT NOT NULL REFERENCES "Exercise"(id) ON DELETE RESTRICT,
  "order" INTEGER NOT NULL CHECK ("order" > 0),
  targetSets INTEGER NOT NULL CHECK (targetSets > 0),
  targetReps INTEGER NOT NULL CHECK (targetReps > 0),
  targetWeightKg REAL NOT NULL CHECK (targetWeightKg >= 0),
  updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS "Workout" (
  id TEXT PRIMARY KEY NOT NULL,
  userId TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  routineDayId TEXT REFERENCES "RoutineDay"(id) ON DELETE SET NULL,
  startedAt TEXT NOT NULL,
  endedAt TEXT,
  restTargetSecs INTEGER CHECK (restTargetSecs IS NULL OR (restTargetSecs >= 60 AND restTargetSecs <= 300)),
  updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS "WorkoutExercise" (
  id TEXT PRIMARY KEY NOT NULL,
  workoutId TEXT NOT NULL REFERENCES "Workout"(id) ON DELETE CASCADE,
  exerciseId TEXT NOT NULL REFERENCES "Exercise"(id) ON DELETE RESTRICT,
  "order" INTEGER NOT NULL CHECK ("order" > 0),
  updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS "SetEntry" (
  id TEXT PRIMARY KEY NOT NULL,
  workoutExerciseId TEXT NOT NULL REFERENCES "WorkoutExercise"(id) ON DELETE CASCADE,
  setNumber INTEGER NOT NULL CHECK (setNumber > 0),
  reps INTEGER NOT NULL CHECK (reps > 0),
  weightKg REAL NOT NULL CHECK (weightKg >= 0),
  restSecs INTEGER CHECK (restSecs IS NULL OR restSecs >= 0),
  isCompleted INTEGER NOT NULL DEFAULT 0 CHECK (isCompleted IN (0, 1)),
  completedAt TEXT,
  updatedAt TEXT NOT NULL,
  UNIQUE (workoutExerciseId, setNumber)
);
CREATE TABLE IF NOT EXISTS "CatalogMeta" (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS "Exercise_ownerId_idx" ON "Exercise"(ownerId);
CREATE INDEX IF NOT EXISTS "Exercise_zone_idx" ON "Exercise"(zone);
CREATE INDEX IF NOT EXISTS "Routine_userId_idx" ON "Routine"(userId);
CREATE INDEX IF NOT EXISTS "RoutineDay_routineId_weekday_idx" ON "RoutineDay"(routineId, weekday);
CREATE INDEX IF NOT EXISTS "RoutineExercise_routineDayId_order_idx" ON "RoutineExercise"(routineDayId, "order");
CREATE INDEX IF NOT EXISTS "RoutineExercise_exerciseId_idx" ON "RoutineExercise"(exerciseId);
CREATE INDEX IF NOT EXISTS "Workout_userId_startedAt_idx" ON "Workout"(userId, startedAt);
CREATE INDEX IF NOT EXISTS "Workout_routineDayId_idx" ON "Workout"(routineDayId);
CREATE INDEX IF NOT EXISTS "WorkoutExercise_workoutId_order_idx" ON "WorkoutExercise"(workoutId, "order");
CREATE INDEX IF NOT EXISTS "WorkoutExercise_exerciseId_idx" ON "WorkoutExercise"(exerciseId);
CREATE INDEX IF NOT EXISTS "SetEntry_workoutExerciseId_completedAt_idx" ON "SetEntry"(workoutExerciseId, completedAt);
`;

const LEGACY_SEED_IDS = [
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000003',
  '00000000-0000-4000-8000-000000000004',
  '00000000-0000-4000-8000-000000000005',
  '00000000-0000-4000-8000-000000000006',
  '00000000-0000-4000-8000-000000000007',
  '00000000-0000-4000-8000-000000000008',
] as const;

async function hasTable(database: SQLiteDatabase, name: string): Promise<boolean> {
  const row = await database.getFirstAsync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?",
    name,
  );
  return row?.name === name;
}

async function ensureCurrentSchema(database: SQLiteDatabase): Promise<void> {
  const hasRoutineDay = await hasTable(database, 'RoutineDay');
  const hasExercise = await hasTable(database, 'Exercise');

  // No hay datos reales: si existe esquema previo incompatible, se reemplaza.
  if (hasExercise && !hasRoutineDay) {
    await database.execAsync(`
      PRAGMA foreign_keys = OFF;
      DROP TABLE IF EXISTS "SetEntry";
      DROP TABLE IF EXISTS "WorkoutExercise";
      DROP TABLE IF EXISTS "Workout";
      DROP TABLE IF EXISTS "RoutineExercise";
      DROP TABLE IF EXISTS "RoutineDay";
      DROP TABLE IF EXISTS "Routine";
      DROP TABLE IF EXISTS "Exercise";
      DROP TABLE IF EXISTS "User";
      DROP TABLE IF EXISTS "CatalogMeta";
      PRAGMA foreign_keys = ON;
    `);
  }

  await database.execAsync(INITIAL_SCHEMA);

  // Seguridad para bases intermedias: asegurar columnas clave.
  const userColumns = await database.getAllAsync<{ name: string }>('PRAGMA table_info("User")');
  const userNames = new Set(userColumns.map((column) => column.name));
  if (!userNames.has('name')) {
    await database.execAsync('ALTER TABLE "User" ADD COLUMN name TEXT NOT NULL DEFAULT \'\'');
  }
  if (!userNames.has('weightKg')) {
    await database.execAsync('ALTER TABLE "User" ADD COLUMN weightKg REAL');
  }
  if (!userNames.has('heightCm')) {
    await database.execAsync('ALTER TABLE "User" ADD COLUMN heightCm REAL');
  }
}

async function seedExercises(database: SQLiteDatabase): Promise<void> {
  const seedUpdatedAt = '2026-12-16T00:00:00.000Z';
  await database.withTransactionAsync(async () => {
    for (const legacyId of LEGACY_SEED_IDS) {
      await database.runAsync(
        'DELETE FROM "Exercise" WHERE id = ? AND isCustom = 0',
        legacyId,
      );
    }

    for (const exercise of EXERCISE_SEED) {
      await database.runAsync(
        `INSERT OR IGNORE INTO "Exercise" (id, name, zone, muscle, muscleGroup, isCustom, ownerId, updatedAt)
         VALUES (?, ?, ?, ?, ?, 0, NULL, ?)`,
        exercise.id,
        exercise.name,
        exercise.zone,
        exercise.muscle,
        exercise.muscle,
        seedUpdatedAt,
      );
    }

    await database.runAsync(
      `INSERT INTO "CatalogMeta" (key, value, updatedAt) VALUES ('CATALOG_VERSION', ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updatedAt = excluded.updatedAt`,
      String(CATALOG_VERSION),
      seedUpdatedAt,
    );
  });
}

export async function initializeDatabase(database: SQLiteDatabase): Promise<void> {
  await ensureCurrentSchema(database);
  await seedExercises(database);
}

export async function openGymRatsDatabase(): Promise<SQLiteDatabase> {
  const database = await openDatabaseAsync('gymrats.db');
  await initializeDatabase(database);
  return database;
}
