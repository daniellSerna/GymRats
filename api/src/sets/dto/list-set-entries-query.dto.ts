import { IsOptional, IsUUID } from 'class-validator';

export class ListSetEntriesQueryDto {
  @IsOptional()
  @IsUUID('4')
  workoutExerciseId?: string;
}
