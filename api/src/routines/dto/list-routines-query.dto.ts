import { IsOptional, IsUUID } from 'class-validator';

export class ListRoutinesQueryDto {
  @IsOptional()
  @IsUUID('4')
  userId?: string;
}
