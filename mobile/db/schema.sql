PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS "User" (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL UNIQUE,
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

CREATE TABLE IF NOT EXISTS "RoutineExercise" (
  id TEXT PRIMARY KEY NOT NULL,
  routineId TEXT NOT NULL REFERENCES "Routine"(id) ON DELETE CASCADE,
  exerciseId TEXT NOT NULL REFERENCES "Exercise"(id) ON DELETE RESTRICT,
  "order" INTEGER NOT NULL,
  targetSets INTEGER,
  restSecs INTEGER CHECK (restSecs IS NULL OR restSecs >= 0),
  updatedAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS "Workout" (
  id TEXT PRIMARY KEY NOT NULL,
  userId TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  startedAt TEXT NOT NULL,
  endedAt TEXT,
  updatedAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS "WorkoutExercise" (
  id TEXT PRIMARY KEY NOT NULL,
  workoutId TEXT NOT NULL REFERENCES "Workout"(id) ON DELETE CASCADE,
  exerciseId TEXT NOT NULL REFERENCES "Exercise"(id) ON DELETE RESTRICT,
  "order" INTEGER NOT NULL,
  updatedAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS "SetEntry" (
  id TEXT PRIMARY KEY NOT NULL,
  workoutExerciseId TEXT NOT NULL REFERENCES "WorkoutExercise"(id) ON DELETE CASCADE,
  setNumber INTEGER NOT NULL CHECK (setNumber > 0),
  reps INTEGER NOT NULL CHECK (reps > 0),
  weightKg REAL NOT NULL CHECK (weightKg >= 0),
  restSecs INTEGER CHECK (restSecs IS NULL OR restSecs >= 0),
  completedAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  UNIQUE (workoutExerciseId, setNumber)
);

CREATE TABLE IF NOT EXISTS "CatalogMeta" (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS "Exercise_ownerId_idx" ON "Exercise"(ownerId);
CREATE INDEX IF NOT EXISTS "Exercise_zone_idx" ON "Exercise"(zone);
CREATE INDEX IF NOT EXISTS "Routine_userId_idx" ON "Routine"(userId);
CREATE INDEX IF NOT EXISTS "RoutineExercise_routineId_order_idx" ON "RoutineExercise"(routineId, "order");
CREATE INDEX IF NOT EXISTS "RoutineExercise_exerciseId_idx" ON "RoutineExercise"(exerciseId);
CREATE INDEX IF NOT EXISTS "Workout_userId_startedAt_idx" ON "Workout"(userId, startedAt);
CREATE INDEX IF NOT EXISTS "WorkoutExercise_workoutId_order_idx" ON "WorkoutExercise"(workoutId, "order");
CREATE INDEX IF NOT EXISTS "WorkoutExercise_exerciseId_idx" ON "WorkoutExercise"(exerciseId);
CREATE INDEX IF NOT EXISTS "SetEntry_workoutExerciseId_completedAt_idx" ON "SetEntry"(workoutExerciseId, completedAt);
