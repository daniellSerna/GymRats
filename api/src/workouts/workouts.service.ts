import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Workout, WorkoutExercise } from '../common/domain.types';
import { resolveUpdatedAt } from '../common/timestamps';
import { ExercisesService } from '../exercises/exercises.service';
import { CreateWorkoutExerciseDto } from './dto/create-workout-exercise.dto';
import { CreateWorkoutDto } from './dto/create-workout.dto';

@Injectable()
export class WorkoutsService {
  private readonly workouts = new Map<string, Workout>();
  private readonly workoutExercises = new Map<string, WorkoutExercise[]>();

  constructor(private readonly exercisesService: ExercisesService) {}

  create(dto: CreateWorkoutDto): Workout {
    if (this.workouts.has(dto.id)) {
      throw new ConflictException(`Workout "${dto.id}" already exists.`);
    }

    const workout: Workout = {
      id: dto.id,
      userId: dto.userId,
      startedAt: dto.startedAt,
      endedAt: dto.endedAt ?? null,
      updatedAt: resolveUpdatedAt(dto.updatedAt),
    };
    this.workouts.set(workout.id, workout);
    this.workoutExercises.set(workout.id, []);
    return workout;
  }

  findAll(userId?: string): Workout[] {
    return Array.from(this.workouts.values()).filter(
      (workout) => userId === undefined || workout.userId === userId,
    );
  }

  addExercise(workoutId: string, dto: CreateWorkoutExerciseDto): WorkoutExercise {
    if (!this.workouts.has(workoutId)) {
      throw new NotFoundException(`Workout "${workoutId}" was not found.`);
    }
    this.exercisesService.findById(dto.exerciseId);

    const exercises = this.workoutExercises.get(workoutId) ?? [];
    if (
      Array.from(this.workoutExercises.values()).some((items) =>
        items.some((exercise) => exercise.id === dto.id),
      )
    ) {
      throw new ConflictException(`Workout exercise "${dto.id}" already exists.`);
    }

    const workoutExercise: WorkoutExercise = {
      id: dto.id,
      workoutId,
      exerciseId: dto.exerciseId,
      order: dto.order,
      updatedAt: resolveUpdatedAt(dto.updatedAt),
    };
    exercises.push(workoutExercise);
    this.workoutExercises.set(workoutId, exercises);
    return workoutExercise;
  }

  findExercises(workoutId: string): WorkoutExercise[] {
    if (!this.workouts.has(workoutId)) {
      throw new NotFoundException(`Workout "${workoutId}" was not found.`);
    }
    return this.workoutExercises.get(workoutId) ?? [];
  }

  findExerciseById(id: string): WorkoutExercise {
    for (const exercises of this.workoutExercises.values()) {
      const workoutExercise = exercises.find((exercise) => exercise.id === id);
      if (workoutExercise) {
        return workoutExercise;
      }
    }
    throw new NotFoundException(`Workout exercise "${id}" was not found.`);
  }
}
