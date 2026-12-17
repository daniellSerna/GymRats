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

export interface RoutineExercise {
  id: string;
  routineId: string;
  exerciseId: string;
  order: number;
  targetSets: number | null;
  restSecs: number | null;
  updatedAt: string;
}

export interface Workout {
  id: string;
  userId: string;
  startedAt: string;
  endedAt: string | null;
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
  completedAt: string;
  updatedAt: string;
}
