import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Stage } from '@prisma/client';
import { JwtGuard } from '../auth/jwt.guard';
import { ApplicationsService } from './applications.service';
import {
  CreateApplicationDto,
  MatchResumeDto,
  UpdateApplicationDto,
  UpdateStageDto,
} from './dto/application.dto';

@Controller('applications')
@UseGuards(JwtGuard)
export class ApplicationsController {
  constructor(private readonly appService: ApplicationsService) {}

  @Get()
  findAll(
    @Req() req: { user: { sub: string } },
    @Query('q') q?: string,
    @Query('stage') stage?: Stage,
    @Query('tag') tag?: string,
  ) {
    return this.appService.findAll(req.user.sub, { q, stage, tag });
  }

  @Get(':id')
  findOne(@Req() req: { user: { sub: string } }, @Param('id') id: string) {
    return this.appService.findOne(req.user.sub, id);
  }

  @Post()
  create(@Req() req: { user: { sub: string } }, @Body() dto: CreateApplicationDto) {
    return this.appService.create(req.user.sub, dto);
  }

  @Patch(':id')
  update(
    @Req() req: { user: { sub: string } },
    @Param('id') id: string,
    @Body() dto: UpdateApplicationDto,
  ) {
    return this.appService.update(req.user.sub, id, dto);
  }

  @Patch(':id/stage')
  updateStage(
    @Req() req: { user: { sub: string } },
    @Param('id') id: string,
    @Body() dto: UpdateStageDto,
  ) {
    return this.appService.updateStage(req.user.sub, id, dto);
  }

  @Delete(':id')
  remove(@Req() req: { user: { sub: string } }, @Param('id') id: string) {
    return this.appService.remove(req.user.sub, id);
  }

  @Post(':id/extract-skills')
  extractSkills(@Req() req: { user: { sub: string } }, @Param('id') id: string) {
    return this.appService.extractSkills(req.user.sub, id);
  }

  @Post(':id/match')
  matchResume(
    @Req() req: { user: { sub: string } },
    @Param('id') id: string,
    @Body() dto: MatchResumeDto,
  ) {
    return this.appService.matchResume(req.user.sub, id, dto.resumeText);
  }
}
