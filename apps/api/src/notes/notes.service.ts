import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateNoteDto } from './dto/note.dto';

@Injectable()
export class NotesService {
  constructor(private readonly prisma: PrismaService) {}

  findByApplication(userId: string, applicationId: string) {
    return this.prisma.note.findMany({
      where: { applicationId, application: { userId } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(userId: string, dto: CreateNoteDto) {
    const app = await this.prisma.application.findFirst({
      where: { id: dto.applicationId, userId },
    });
    if (!app) throw new NotFoundException('Application not found');

    return this.prisma.note.create({
      data: {
        applicationId: dto.applicationId,
        content: dto.content.trim(),
      },
    });
  }

  async remove(userId: string, id: string) {
    const note = await this.prisma.note.findFirst({
      where: { id, application: { userId } },
    });
    if (!note) throw new NotFoundException('Note not found');
    await this.prisma.note.delete({ where: { id } });
    return { deleted: true, id };
  }
}
