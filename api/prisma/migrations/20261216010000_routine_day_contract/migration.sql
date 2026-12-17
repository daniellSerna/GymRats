-- Replace schema for routine-day contract (no real data).
DROP TABLE IF EXISTS "SetEntry";
DROP TABLE IF EXISTS "WorkoutExercise";
DROP TABLE IF EXISTS "Workout";
DROP TABLE IF EXISTS "RoutineExercise";
DROP TABLE IF EXISTS "RoutineDay";
DROP TABLE IF EXISTS "Routine";
DROP TABLE IF EXISTS "Exercise";
DROP TABLE IF EXISTS "User";
DROP TABLE IF EXISTS "CatalogMeta";

CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "email" TEXT,
    "weightKg" DOUBLE PRECISION,
    "heightCm" DOUBLE PRECISION,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Exercise" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "zone" TEXT NOT NULL DEFAULT '',
    "muscle" TEXT NOT NULL DEFAULT '',
    "muscleGroup" TEXT NOT NULL,
    "isCustom" BOOLEAN NOT NULL DEFAULT false,
    "ownerId" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Exercise_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Routine" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Routine_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RoutineDay" (
    "id" TEXT NOT NULL,
    "routineId" TEXT NOT NULL,
    "weekday" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RoutineDay_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "RoutineDay_weekday_check" CHECK ("weekday" >= 1 AND "weekday" <= 7)
);

CREATE TABLE "RoutineExercise" (
    "id" TEXT NOT NULL,
    "routineDayId" TEXT NOT NULL,
    "exerciseId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "targetSets" INTEGER NOT NULL,
    "targetReps" INTEGER NOT NULL,
    "targetWeightKg" DOUBLE PRECISION NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RoutineExercise_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "RoutineExercise_order_check" CHECK ("order" > 0),
    CONSTRAINT "RoutineExercise_targetSets_check" CHECK ("targetSets" > 0),
    CONSTRAINT "RoutineExercise_targetReps_check" CHECK ("targetReps" > 0),
    CONSTRAINT "RoutineExercise_targetWeightKg_check" CHECK ("targetWeightKg" >= 0)
);

CREATE TABLE "Workout" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "routineDayId" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "endedAt" TIMESTAMP(3),
    "restTargetSecs" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Workout_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Workout_restTargetSecs_check" CHECK ("restTargetSecs" IS NULL OR ("restTargetSecs" >= 60 AND "restTargetSecs" <= 300))
);

CREATE TABLE "WorkoutExercise" (
    "id" TEXT NOT NULL,
    "workoutId" TEXT NOT NULL,
    "exerciseId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "WorkoutExercise_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "WorkoutExercise_order_check" CHECK ("order" > 0)
);

CREATE TABLE "SetEntry" (
    "id" TEXT NOT NULL,
    "workoutExerciseId" TEXT NOT NULL,
    "setNumber" INTEGER NOT NULL,
    "reps" INTEGER NOT NULL,
    "weightKg" DOUBLE PRECISION NOT NULL,
    "restSecs" INTEGER,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "completedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SetEntry_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "SetEntry_setNumber_check" CHECK ("setNumber" > 0),
    CONSTRAINT "SetEntry_reps_check" CHECK ("reps" > 0),
    CONSTRAINT "SetEntry_weightKg_check" CHECK ("weightKg" >= 0),
    CONSTRAINT "SetEntry_restSecs_check" CHECK ("restSecs" IS NULL OR "restSecs" >= 0)
);

CREATE TABLE "CatalogMeta" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CatalogMeta_pkey" PRIMARY KEY ("key")
);

CREATE INDEX "Exercise_ownerId_idx" ON "Exercise"("ownerId");
CREATE INDEX "Exercise_zone_idx" ON "Exercise"("zone");
CREATE INDEX "Routine_userId_idx" ON "Routine"("userId");
CREATE UNIQUE INDEX "RoutineDay_routineId_weekday_key" ON "RoutineDay"("routineId", "weekday");
CREATE INDEX "RoutineDay_routineId_weekday_idx" ON "RoutineDay"("routineId", "weekday");
CREATE INDEX "RoutineExercise_routineDayId_order_idx" ON "RoutineExercise"("routineDayId", "order");
CREATE INDEX "RoutineExercise_exerciseId_idx" ON "RoutineExercise"("exerciseId");
CREATE INDEX "Workout_userId_startedAt_idx" ON "Workout"("userId", "startedAt");
CREATE INDEX "Workout_routineDayId_idx" ON "Workout"("routineDayId");
CREATE INDEX "WorkoutExercise_workoutId_order_idx" ON "WorkoutExercise"("workoutId", "order");
CREATE INDEX "WorkoutExercise_exerciseId_idx" ON "WorkoutExercise"("exerciseId");
CREATE UNIQUE INDEX "SetEntry_workoutExerciseId_setNumber_key" ON "SetEntry"("workoutExerciseId", "setNumber");
CREATE INDEX "SetEntry_workoutExerciseId_completedAt_idx" ON "SetEntry"("workoutExerciseId", "completedAt");

ALTER TABLE "Exercise" ADD CONSTRAINT "Exercise_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Routine" ADD CONSTRAINT "Routine_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RoutineDay" ADD CONSTRAINT "RoutineDay_routineId_fkey" FOREIGN KEY ("routineId") REFERENCES "Routine"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RoutineExercise" ADD CONSTRAINT "RoutineExercise_routineDayId_fkey" FOREIGN KEY ("routineDayId") REFERENCES "RoutineDay"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RoutineExercise" ADD CONSTRAINT "RoutineExercise_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "Exercise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Workout" ADD CONSTRAINT "Workout_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Workout" ADD CONSTRAINT "Workout_routineDayId_fkey" FOREIGN KEY ("routineDayId") REFERENCES "RoutineDay"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "WorkoutExercise" ADD CONSTRAINT "WorkoutExercise_workoutId_fkey" FOREIGN KEY ("workoutId") REFERENCES "Workout"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WorkoutExercise" ADD CONSTRAINT "WorkoutExercise_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "Exercise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "SetEntry" ADD CONSTRAINT "SetEntry_workoutExerciseId_fkey" FOREIGN KEY ("workoutExerciseId") REFERENCES "WorkoutExercise"("id") ON DELETE CASCADE ON UPDATE CASCADE;
