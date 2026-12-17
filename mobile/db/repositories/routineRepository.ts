import type { SQLiteDatabase } from 'expo-sqlite';
import type { Routine, RoutineDay, RoutineExercise } from '../types';
import { createClientId, nowIso } from './ids';

export interface RoutineExerciseInput {
  id?: string;
  exerciseId: string;
  order: number;
  targetSets: number;
  targetReps: number;
  targetWeightKg: number;
}

export interface RoutineDayInput {
  id?: string;
  weekday: number; // 1=lunes ... 7=domingo
  exercises: RoutineExerciseInput[];
}

export interface SaveRoutineInput {
  id?: string;
  userId: string;
  name: string;
  days: RoutineDayInput[];
}

export interface RoutineExerciseDetail extends RoutineExercise {
  exerciseName: string;
  zone: string;
  muscle: string;
}

export interface RoutineDayDetail extends RoutineDay {
  exercises: RoutineExerciseDetail[];
}

export interface RoutineDetail extends Routine {
  days: RoutineDayDetail[];
}

function assertWeekday(weekday: number): void {
  if (!Number.isInteger(weekday) || weekday < 1 || weekday > 7) {
    throw new Error('weekday debe estar entre 1 y 7.');
  }
}

export async function listRoutines(
  database: SQLiteDatabase,
  userId: string,
): Promise<Routine[]> {
  return database.getAllAsync<Routine>(
    'SELECT * FROM "Routine" WHERE userId = ? ORDER BY updatedAt DESC, name',
    userId,
  );
}

export async function getRoutineWithDays(
  database: SQLiteDatabase,
  routineId: string,
): Promise<RoutineDetail | null> {
  const routine = await database.getFirstAsync<Routine>(
    'SELECT * FROM "Routine" WHERE id = ?',
    routineId,
  );
  if (!routine) {
    return null;
  }

  const days = await database.getAllAsync<RoutineDay>(
    'SELECT * FROM "RoutineDay" WHERE routineId = ? ORDER BY weekday',
    routineId,
  );

  const dayDetails: RoutineDayDetail[] = [];
  for (const day of days) {
    const exercises = await database.getAllAsync<RoutineExerciseDetail>(
      `SELECT re.*, e.name AS exerciseName, e.zone, e.muscle
       FROM "RoutineExercise" re
       INNER JOIN "Exercise" e ON e.id = re.exerciseId
       WHERE re.routineDayId = ?
       ORDER BY re."order", re.id`,
      day.id,
    );
    dayDetails.push({ ...day, exercises });
  }

  return { ...routine, days: dayDetails };
}

export async function saveRoutine(
  database: SQLiteDatabase,
  input: SaveRoutineInput,
): Promise<RoutineDetail> {
  const routineId = input.id ?? createClientId();
  const now = nowIso();
  const name = input.name.trim();

  await database.withTransactionAsync(async () => {
    await database.runAsync(
      `INSERT INTO "Routine" (id, name, userId, updatedAt)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         userId = excluded.userId,
         updatedAt = excluded.updatedAt`,
      routineId,
      name,
      input.userId,
      now,
    );

    const existingDays = await database.getAllAsync<{ id: string }>(
      'SELECT id FROM "RoutineDay" WHERE routineId = ?',
      routineId,
    );
    const keepDayIds = new Set<string>();

    for (const day of input.days) {
      assertWeekday(day.weekday);
      const existingByWeekday = await database.getFirstAsync<{ id: string }>(
        'SELECT id FROM "RoutineDay" WHERE routineId = ? AND weekday = ?',
        routineId,
        day.weekday,
      );
      const finalDayId = existingByWeekday?.id ?? day.id ?? createClientId();
      keepDayIds.add(finalDayId);

      if (existingByWeekday) {
        await database.runAsync(
          'UPDATE "RoutineDay" SET weekday = ?, updatedAt = ? WHERE id = ?',
          day.weekday,
          now,
          finalDayId,
        );
      } else {
        await database.runAsync(
          `INSERT INTO "RoutineDay" (id, routineId, weekday, updatedAt)
           VALUES (?, ?, ?, ?)`,
          finalDayId,
          routineId,
          day.weekday,
          now,
        );
      }

      const existingExercises = await database.getAllAsync<{ id: string }>(
        'SELECT id FROM "RoutineExercise" WHERE routineDayId = ?',
        finalDayId,
      );
      const keepExerciseIds = new Set<string>();

      for (const exercise of day.exercises) {
        const exerciseId = exercise.id ?? createClientId();
        keepExerciseIds.add(exerciseId);
        await database.runAsync(
          `INSERT INTO "RoutineExercise"
            (id, routineDayId, exerciseId, "order", targetSets, targetReps, targetWeightKg, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             exerciseId = excluded.exerciseId,
             "order" = excluded."order",
             targetSets = excluded.targetSets,
             targetReps = excluded.targetReps,
             targetWeightKg = excluded.targetWeightKg,
             updatedAt = excluded.updatedAt`,
          exerciseId,
          finalDayId,
          exercise.exerciseId,
          exercise.order,
          exercise.targetSets,
          exercise.targetReps,
          exercise.targetWeightKg,
          now,
        );
      }

      for (const row of existingExercises) {
        if (!keepExerciseIds.has(row.id)) {
          await database.runAsync('DELETE FROM "RoutineExercise" WHERE id = ?', row.id);
        }
      }
    }

    for (const row of existingDays) {
      if (!keepDayIds.has(row.id)) {
        await database.runAsync('DELETE FROM "RoutineDay" WHERE id = ?', row.id);
      }
    }
  });

  const saved = await getRoutineWithDays(database, routineId);
  if (!saved) {
    throw new Error('No se pudo cargar la rutina guardada.');
  }
  return saved;
}

export async function deleteRoutine(database: SQLiteDatabase, id: string): Promise<void> {
  await database.runAsync('DELETE FROM "Routine" WHERE id = ?', id);
}

export async function getRoutineDayForWeekday(
  database: SQLiteDatabase,
  userId: string,
  weekday: number,
): Promise<RoutineDayDetail | null> {
  assertWeekday(weekday);
  const day = await database.getFirstAsync<RoutineDay & { routineName: string }>(
    `SELECT rd.*, r.name AS routineName
     FROM "RoutineDay" rd
     INNER JOIN "Routine" r ON r.id = rd.routineId
     WHERE r.userId = ? AND rd.weekday = ?
     ORDER BY r.updatedAt DESC
     LIMIT 1`,
    userId,
    weekday,
  );
  if (!day) {
    return null;
  }

  const exercises = await database.getAllAsync<RoutineExerciseDetail>(
    `SELECT re.*, e.name AS exerciseName, e.zone, e.muscle
     FROM "RoutineExercise" re
     INNER JOIN "Exercise" e ON e.id = re.exerciseId
     WHERE re.routineDayId = ?
     ORDER BY re."order", re.id`,
    day.id,
  );

  return { id: day.id, routineId: day.routineId, weekday: day.weekday, updatedAt: day.updatedAt, exercises };
}
