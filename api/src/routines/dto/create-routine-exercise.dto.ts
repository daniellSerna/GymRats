import { IsInt, IsOptional, IsUUID, Min } from 'class-validator';
import { ClientEntityDto } from '../../common/dtos/client-entity.dto';

export class CreateRoutineExerciseDto extends ClientEntityDto {
  @IsUUID('4')
  exerciseId!: string;

  @IsInt()
  @Min(0)
  order!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  targetSets?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  restSecs?: number | null;
}
