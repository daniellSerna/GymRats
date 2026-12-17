import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import type { Routine, RoutineExercise } from '../common/domain.types';
import { CreateRoutineExerciseDto } from './dto/create-routine-exercise.dto';
import { CreateRoutineDto } from './dto/create-routine.dto';
import { ListRoutinesQueryDto } from './dto/list-routines-query.dto';
import { RoutinesService } from './routines.service';

@Controller('routines')
export class RoutinesController {
  constructor(private readonly routinesService: RoutinesService) {}

  @Get()
  findAll(@Query() query: ListRoutinesQueryDto): Routine[] {
    return this.routinesService.findAll(query.userId);
  }

  @Post()
  create(@Body() dto: CreateRoutineDto): Routine {
    return this.routinesService.create(dto);
  }

  @Get(':id/exercises')
  findExercises(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): RoutineExercise[] {
    return this.routinesService.findExercises(id);
  }

  @Post(':id/exercises')
  addExercise(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: CreateRoutineExerciseDto,
  ): RoutineExercise {
    return this.routinesService.addExercise(id, dto);
  }
}
