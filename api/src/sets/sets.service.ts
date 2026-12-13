import { ConflictException, Injectable } from '@nestjs/common';
import { SetEntry } from '../common/domain.types';
import { resolveUpdatedAt } from '../common/timestamps';
import { WorkoutsService } from '../workouts/workouts.service';
import { CreateSetEntryDto } from './dto/create-set-entry.dto';

@Injectable()
export class SetsService {
  private readonly entries = new Map<string, SetEntry>();

  constructor(private readonly workoutsService: WorkoutsService) {}

  create(dto: CreateSetEntryDto): SetEntry {
    this.workoutsService.findExerciseById(dto.workoutExerciseId);
    if (this.entries.has(dto.id)) {
      throw new ConflictException(`Set entry "${dto.id}" already exists.`);
    }
    if (
      Array.from(this.entries.values()).some(
        (entry) =>
          entry.workoutExerciseId === dto.workoutExerciseId &&
          entry.setNumber === dto.setNumber,
      )
    ) {
      throw new ConflictException(
        `Set number ${dto.setNumber} already exists for workout exercise "${dto.workoutExerciseId}".`,
      );
    }

    const entry: SetEntry = {
      id: dto.id,
      workoutExerciseId: dto.workoutExerciseId,
      setNumber: dto.setNumber,
      reps: dto.reps,
      weightKg: dto.weightKg,
      restSecs: dto.restSecs ?? null,
      completedAt: dto.completedAt,
      updatedAt: resolveUpdatedAt(dto.updatedAt),
    };
    this.entries.set(entry.id, entry);
    return entry;
  }

  findAll(workoutExerciseId?: string): SetEntry[] {
    return Array.from(this.entries.values()).filter(
      (entry) =>
        workoutExerciseId === undefined || entry.workoutExerciseId === workoutExerciseId,
    );
  }
}
