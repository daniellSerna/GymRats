import { IsDateString, IsOptional, IsUUID } from 'class-validator';

export class ClientEntityDto {
  @IsUUID('4')
  id!: string;

  @IsOptional()
  @IsDateString()
  updatedAt?: string;
}
