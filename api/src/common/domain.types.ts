export interface TrackedEntity {
  id: string;
  updatedAt: string;
}

export interface Exercise extends TrackedEntity {
  name: string;
  muscleGroup: string;
  isCustom: boolean;
  ownerId: string | null;
}

export interface Routine extends TrackedEntity {
  name: string;
  userId: string;
}

export interface RoutineExercise extends TrackedEntity {
  routineId: string;
  exerciseId: string;
  order: number;
  targetSets: number | null;
  restSecs: number | null;
}

export interface Workout extends TrackedEntity {
  userId: string;
  startedAt: string;
  endedAt: string | null;
}

export interface WorkoutExercise extends TrackedEntity {
  workoutId: string;
  exerciseId: string;
  order: number;
}

export interface SetEntry extends TrackedEntity {
  workoutExerciseId: string;
  setNumber: number;
  reps: number;
  weightKg: number;
  restSecs: number | null;
  completedAt: string;
}
