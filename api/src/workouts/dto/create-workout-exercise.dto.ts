import { IsInt, IsUUID, Min } from 'class-validator';
import { ClientEntityDto } from '../../common/dtos/client-entity.dto';

export class CreateWorkoutExerciseDto extends ClientEntityDto {
  @IsUUID('4')
  exerciseId!: string;

  @IsInt()
  @Min(0)
  order!: number;
}
