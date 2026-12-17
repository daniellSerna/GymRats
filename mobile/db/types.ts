export interface UserProfile {
  id: string;
  name: string;
  email: string | null;
  weightKg: number | null;
  heightCm: number | null;
  updatedAt: string;
}

export interface Exercise {
  id: string;
  name: string;
  zone: string;
  muscle: string;
  muscleGroup: string;
  isCustom: boolean;
  ownerId: string | null;
  updatedAt: string;
}

export interface Routine {
  id: string;
  name: string;
  userId: string;
  updatedAt: string;
}

export interface RoutineDay {
  id: string;
  routineId: string;
  weekday: number; // 1..7 (lunes..domingo)
  updatedAt: string;
}

export interface RoutineExercise {
  id: string;
  routineDayId: string;
  exerciseId: string;
  order: number;
  targetSets: number;
  targetReps: number;
  targetWeightKg: number;
  updatedAt: string;
}

export interface Workout {
  id: string;
  userId: string;
  routineDayId: string | null;
  startedAt: string;
  endedAt: string | null;
  restTargetSecs: number | null;
  updatedAt: string;
}

export interface WorkoutExercise {
  id: string;
  workoutId: string;
  exerciseId: string;
  order: number;
  updatedAt: string;
}

export interface SetEntry {
  id: string;
  workoutExerciseId: string;
  setNumber: number;
  reps: number;
  weightKg: number;
  restSecs: number | null;
  isCompleted: boolean;
  completedAt: string | null;
  updatedAt: string;
}
