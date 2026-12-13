import { IsOptional, IsUUID } from 'class-validator';

export class ListWorkoutsQueryDto {
  @IsOptional()
  @IsUUID('4')
  userId?: string;
}
