import { IsDateString, IsInt, IsNumber, IsOptional, IsUUID, Min } from 'class-validator';
import { ClientEntityDto } from '../../common/dtos/client-entity.dto';

export class CreateSetEntryDto extends ClientEntityDto {
  @IsUUID('4')
  workoutExerciseId!: string;

  @IsInt()
  @Min(1)
  setNumber!: number;

  @IsInt()
  @Min(1)
  reps!: number;

  @IsNumber()
  @Min(0)
  weightKg!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  restSecs?: number | null;

  @IsDateString()
  completedAt!: string;
}
