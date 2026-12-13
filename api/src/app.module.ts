import { Module } from '@nestjs/common';
import { ExercisesModule } from './exercises/exercises.module';
import { RoutinesModule } from './routines/routines.module';
import { SetsModule } from './sets/sets.module';
import { WorkoutsModule } from './workouts/workouts.module';

@Module({
  imports: [ExercisesModule, RoutinesModule, WorkoutsModule, SetsModule],
})
export class AppModule {}
