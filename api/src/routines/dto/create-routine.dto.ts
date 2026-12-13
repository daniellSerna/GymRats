import { IsString, IsUUID, Length } from 'class-validator';
import { ClientEntityDto } from '../../common/dtos/client-entity.dto';

export class CreateRoutineDto extends ClientEntityDto {
  @IsString()
  @Length(1, 120)
  name!: string;

  @IsUUID('4')
  userId!: string;
}
