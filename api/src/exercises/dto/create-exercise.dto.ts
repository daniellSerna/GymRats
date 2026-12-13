import { IsBoolean, IsOptional, IsString, IsUUID, Length } from 'class-validator';
import { ClientEntityDto } from '../../common/dtos/client-entity.dto';

export class CreateExerciseDto extends ClientEntityDto {
  @IsString()
  @Length(1, 120)
  name!: string;

  @IsString()
  @Length(1, 80)
  muscleGroup!: string;

  @IsOptional()
  @IsBoolean()
  isCustom?: boolean;

  @IsOptional()
  @IsUUID('4')
  ownerId?: string | null;
}
