import { IsOptional, IsUUID } from 'class-validator';

export class ListExercisesQueryDto {
  @IsOptional()
  @IsUUID('4')
  ownerId?: string;
}
