import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import type { Exercise } from '../common/domain.types';
import { CreateExerciseDto } from './dto/create-exercise.dto';
import { ListExercisesQueryDto } from './dto/list-exercises-query.dto';
import { ExercisesService } from './exercises.service';

@Controller('exercises')
export class ExercisesController {
  constructor(private readonly exercisesService: ExercisesService) {}

  @Get()
  findAll(@Query() query: ListExercisesQueryDto): Exercise[] {
    return this.exercisesService.findAll(query.ownerId);
  }

  @Post()
  create(@Body() dto: CreateExerciseDto): Exercise {
    return this.exercisesService.create(dto);
  }
}
