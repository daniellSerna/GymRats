import { Module } from '@nestjs/common';
import { WorkoutsModule } from '../workouts/workouts.module';
import { SetsController } from './sets.controller';
import { SetsService } from './sets.service';

@Module({
  imports: [WorkoutsModule],
  controllers: [SetsController],
  providers: [SetsService],
})
export class SetsModule {}
