import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import type { SetEntry } from '../common/domain.types';
import { CreateSetEntryDto } from './dto/create-set-entry.dto';
import { ListSetEntriesQueryDto } from './dto/list-set-entries-query.dto';
import { SetsService } from './sets.service';

@Controller('sets')
export class SetsController {
  constructor(private readonly setsService: SetsService) {}

  @Get()
  findAll(@Query() query: ListSetEntriesQueryDto): SetEntry[] {
    return this.setsService.findAll(query.workoutExerciseId);
  }

  @Post()
  create(@Body() dto: CreateSetEntryDto): SetEntry {
    return this.setsService.create(dto);
  }
}
