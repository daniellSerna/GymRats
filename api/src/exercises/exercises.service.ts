import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Exercise } from '../common/domain.types';
import { resolveUpdatedAt } from '../common/timestamps';
import { CreateExerciseDto } from './dto/create-exercise.dto';

@Injectable()
export class ExercisesService {
  private readonly exercises = new Map<string, Exercise>();

  create(dto: CreateExerciseDto): Exercise {
    if (this.exercises.has(dto.id)) {
      throw new ConflictException(`Exercise "${dto.id}" already exists.`);
    }

    const exercise: Exercise = {
      id: dto.id,
      name: dto.name,
      muscleGroup: dto.muscleGroup,
      isCustom: dto.isCustom ?? false,
      ownerId: dto.ownerId ?? null,
      updatedAt: resolveUpdatedAt(dto.updatedAt),
    };

    this.exercises.set(exercise.id, exercise);
    return exercise;
  }

  findAll(ownerId?: string): Exercise[] {
    return Array.from(this.exercises.values()).filter(
      (exercise) => !exercise.isCustom || exercise.ownerId === ownerId,
    );
  }

  findById(id: string): Exercise {
    const exercise = this.exercises.get(id);
    if (!exercise) {
      throw new NotFoundException(`Exercise "${id}" was not found.`);
    }

    return exercise;
  }
}
