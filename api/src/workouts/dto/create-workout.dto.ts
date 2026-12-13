import { IsDateString, IsOptional, IsUUID } from 'class-validator';
import { ClientEntityDto } from '../../common/dtos/client-entity.dto';

export class CreateWorkoutDto extends ClientEntityDto {
  @IsUUID('4')
  userId!: string;

  @IsDateString()
  startedAt!: string;

  @IsOptional()
  @IsDateString()
  endedAt?: string | null;
}
