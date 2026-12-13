import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Routine, RoutineExercise } from '../common/domain.types';
import { resolveUpdatedAt } from '../common/timestamps';
import { ExercisesService } from '../exercises/exercises.service';
import { CreateRoutineExerciseDto } from './dto/create-routine-exercise.dto';
import { CreateRoutineDto } from './dto/create-routine.dto';

@Injectable()
export class RoutinesService {
  private readonly routines = new Map<string, Routine>();
  private readonly routineExercises = new Map<string, RoutineExercise[]>();

  constructor(private readonly exercisesService: ExercisesService) {}

  create(dto: CreateRoutineDto): Routine {
    if (this.routines.has(dto.id)) {
      throw new ConflictException(`Routine "${dto.id}" already exists.`);
    }

    const routine: Routine = {
      id: dto.id,
      name: dto.name,
      userId: dto.userId,
      updatedAt: resolveUpdatedAt(dto.updatedAt),
    };
    this.routines.set(routine.id, routine);
    this.routineExercises.set(routine.id, []);
    return routine;
  }

  findAll(userId?: string): Routine[] {
    return Array.from(this.routines.values()).filter(
      (routine) => userId === undefined || routine.userId === userId,
    );
  }

  addExercise(routineId: string, dto: CreateRoutineExerciseDto): RoutineExercise {
    if (!this.routines.has(routineId)) {
      throw new NotFoundException(`Routine "${routineId}" was not found.`);
    }
    this.exercisesService.findById(dto.exerciseId);

    const exercises = this.routineExercises.get(routineId) ?? [];
    if (
      Array.from(this.routineExercises.values()).some((items) =>
        items.some((exercise) => exercise.id === dto.id),
      )
    ) {
      throw new ConflictException(`Routine exercise "${dto.id}" already exists.`);
    }

    const routineExercise: RoutineExercise = {
      id: dto.id,
      routineId,
      exerciseId: dto.exerciseId,
      order: dto.order,
      targetSets: dto.targetSets ?? null,
      restSecs: dto.restSecs ?? null,
      updatedAt: resolveUpdatedAt(dto.updatedAt),
    };
    exercises.push(routineExercise);
    this.routineExercises.set(routineId, exercises);
    return routineExercise;
  }

  findExercises(routineId: string): RoutineExercise[] {
    if (!this.routines.has(routineId)) {
      throw new NotFoundException(`Routine "${routineId}" was not found.`);
    }
    return this.routineExercises.get(routineId) ?? [];
  }
}
