import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import type { Workout, WorkoutExercise } from '../common/domain.types';
import { CreateWorkoutExerciseDto } from './dto/create-workout-exercise.dto';
import { CreateWorkoutDto } from './dto/create-workout.dto';
import { ListWorkoutsQueryDto } from './dto/list-workouts-query.dto';
import { WorkoutsService } from './workouts.service';

@Controller('workouts')
export class WorkoutsController {
  constructor(private readonly workoutsService: WorkoutsService) {}

  @Get()
  findAll(@Query() query: ListWorkoutsQueryDto): Workout[] {
    return this.workoutsService.findAll(query.userId);
  }

  @Post()
  create(@Body() dto: CreateWorkoutDto): Workout {
    return this.workoutsService.create(dto);
  }

  @Get(':id/exercises')
  findExercises(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): WorkoutExercise[] {
    return this.workoutsService.findExercises(id);
  }

  @Post(':id/exercises')
  addExercise(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: CreateWorkoutExerciseDto,
  ): WorkoutExercise {
    return this.workoutsService.addExercise(id, dto);
  }
}
