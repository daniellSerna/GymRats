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
