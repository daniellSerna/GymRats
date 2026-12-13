import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

export type { SQLiteDatabase };

const INITIAL_SCHEMA = `
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS "User" (
  id TEXT PRIMARY KEY NOT NULL, email TEXT NOT NULL UNIQUE, updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS "Exercise" (
  id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, muscleGroup TEXT NOT NULL,
  isCustom INTEGER NOT NULL DEFAULT 0 CHECK (isCustom IN (0, 1)),
  ownerId TEXT REFERENCES "User"(id) ON DELETE SET NULL, updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS "Routine" (
  id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL,
  userId TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE, updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS "RoutineExercise" (
  id TEXT PRIMARY KEY NOT NULL,
  routineId TEXT NOT NULL REFERENCES "Routine"(id) ON DELETE CASCADE,
  exerciseId TEXT NOT NULL REFERENCES "Exercise"(id) ON DELETE RESTRICT,
  "order" INTEGER NOT NULL, targetSets INTEGER,
  restSecs INTEGER CHECK (restSecs IS NULL OR restSecs >= 0), updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS "Workout" (
  id TEXT PRIMARY KEY NOT NULL, userId TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  startedAt TEXT NOT NULL, endedAt TEXT, updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS "WorkoutExercise" (
  id TEXT PRIMARY KEY NOT NULL,
  workoutId TEXT NOT NULL REFERENCES "Workout"(id) ON DELETE CASCADE,
  exerciseId TEXT NOT NULL REFERENCES "Exercise"(id) ON DELETE RESTRICT,
  "order" INTEGER NOT NULL, updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS "SetEntry" (
  id TEXT PRIMARY KEY NOT NULL,
  workoutExerciseId TEXT NOT NULL REFERENCES "WorkoutExercise"(id) ON DELETE CASCADE,
  setNumber INTEGER NOT NULL CHECK (setNumber > 0), reps INTEGER NOT NULL CHECK (reps > 0),
  weightKg REAL NOT NULL CHECK (weightKg >= 0),
  restSecs INTEGER CHECK (restSecs IS NULL OR restSecs >= 0),
  completedAt TEXT NOT NULL, updatedAt TEXT NOT NULL,
  UNIQUE (workoutExerciseId, setNumber)
);
CREATE INDEX IF NOT EXISTS "Exercise_ownerId_idx" ON "Exercise"(ownerId);
CREATE INDEX IF NOT EXISTS "Routine_userId_idx" ON "Routine"(userId);
CREATE INDEX IF NOT EXISTS "RoutineExercise_routineId_order_idx" ON "RoutineExercise"(routineId, "order");
CREATE INDEX IF NOT EXISTS "RoutineExercise_exerciseId_idx" ON "RoutineExercise"(exerciseId);
CREATE INDEX IF NOT EXISTS "Workout_userId_startedAt_idx" ON "Workout"(userId, startedAt);
CREATE INDEX IF NOT EXISTS "WorkoutExercise_workoutId_order_idx" ON "WorkoutExercise"(workoutId, "order");
CREATE INDEX IF NOT EXISTS "WorkoutExercise_exerciseId_idx" ON "WorkoutExercise"(exerciseId);
CREATE INDEX IF NOT EXISTS "SetEntry_workoutExerciseId_completedAt_idx" ON "SetEntry"(workoutExerciseId, completedAt);
INSERT OR IGNORE INTO "Exercise" (id, name, muscleGroup, isCustom, ownerId, updatedAt) VALUES
  ('00000000-0000-4000-8000-000000000001', 'Press de banca', 'Pecho', 0, NULL, '2026-12-13T00:00:00.000Z'),
  ('00000000-0000-4000-8000-000000000002', 'Sentadilla con barra', 'Piernas', 0, NULL, '2026-12-13T00:00:00.000Z'),
  ('00000000-0000-4000-8000-000000000003', 'Peso muerto', 'Espalda', 0, NULL, '2026-12-13T00:00:00.000Z'),
  ('00000000-0000-4000-8000-000000000004', 'Press militar', 'Hombros', 0, NULL, '2026-12-13T00:00:00.000Z'),
  ('00000000-0000-4000-8000-000000000005', 'Remo con barra', 'Espalda', 0, NULL, '2026-12-13T00:00:00.000Z'),
  ('00000000-0000-4000-8000-000000000006', 'Curl de bíceps', 'Brazos', 0, NULL, '2026-12-13T00:00:00.000Z'),
  ('00000000-0000-4000-8000-000000000007', 'Extensión de tríceps en polea', 'Brazos', 0, NULL, '2026-12-13T00:00:00.000Z'),
  ('00000000-0000-4000-8000-000000000008', 'Elevación lateral', 'Hombros', 0, NULL, '2026-12-13T00:00:00.000Z');
`;

export async function initializeDatabase(database: SQLiteDatabase): Promise<void> {
  await database.execAsync(INITIAL_SCHEMA);
}

export async function openGymRatsDatabase(): Promise<SQLiteDatabase> {
  const database = await openDatabaseAsync('gymrats.db');
  await initializeDatabase(database);
  return database;
}
