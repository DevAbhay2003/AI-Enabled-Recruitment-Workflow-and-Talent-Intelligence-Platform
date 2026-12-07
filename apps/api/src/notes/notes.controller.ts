import { Body, Controller, Delete, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtGuard } from '../auth/jwt.guard';
import { CreateNoteDto } from './dto/note.dto';
import { NotesService } from './notes.service';

@Controller('notes')
@UseGuards(JwtGuard)
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Get()
  findByApplication(@Req() req: { user: { sub: string } }, @Query('applicationId') applicationId: string) {
    return this.notesService.findByApplication(req.user.sub, applicationId);
  }

  @Post()
  create(@Req() req: { user: { sub: string } }, @Body() dto: CreateNoteDto) {
    return this.notesService.create(req.user.sub, dto);
  }

  @Delete(':id')
  remove(@Req() req: { user: { sub: string } }, @Param('id') id: string) {
    return this.notesService.remove(req.user.sub, id);
  }
}
