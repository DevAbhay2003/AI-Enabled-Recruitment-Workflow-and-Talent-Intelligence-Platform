import { Injectable, Logger, NotFoundException, OnModuleDestroy } from '@nestjs/common';
import { Queue } from 'bullmq';
import { buildTaskICS } from '../common/ics.util';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTaskDto, UpdateTaskDto } from './dto/task.dto';

@Injectable()
export class TasksService implements OnModuleDestroy {
  private readonly logger = new Logger(TasksService.name);
  private reminderQueue: Queue | null = null;

  constructor(private readonly prisma: PrismaService) {
    if (process.env.ENABLE_BULLMQ === 'true') {
      this.reminderQueue = new Queue('reminders', {
        connection: {
          host: process.env.REDIS_HOST || 'localhost',
          port: Number(process.env.REDIS_PORT || 6379),
        },
      });
    }
  }

  async onModuleDestroy() {
    if (this.reminderQueue) {
      await this.reminderQueue.close();
    }
  }

  findAll(userId: string, applicationId?: string) {
    return this.prisma.task.findMany({
      where: {
        application: { userId },
        ...(applicationId ? { applicationId } : {}),
      },
      include: {
        application: { include: { company: true } },
      },
      orderBy: { dueAt: 'asc' },
    });
  }

  async create(userId: string, dto: CreateTaskDto) {
    const app = await this.prisma.application.findFirst({
      where: { id: dto.applicationId, userId },
      include: { company: true },
    });
    if (!app) throw new NotFoundException('Application not found');

    const dueAt = new Date(dto.dueAt);
    const task = await this.prisma.task.create({
      data: {
        applicationId: dto.applicationId,
        title: dto.title.trim(),
        dueAt,
      },
    });

    const delay = Math.max(0, dueAt.getTime() - Date.now() - 30 * 60 * 1000);
    if (this.reminderQueue) {
      try {
        await this.reminderQueue.add(
          'notify',
          {
            userId,
            taskId: task.id,
            title: task.title,
            dueAt: dueAt.toISOString(),
            roleTitle: app.roleTitle,
            companyName: app.company?.name || '',
          },
          { delay, removeOnComplete: true },
        );
      } catch (err) {
        this.logger.warn(`Could not enqueue BullMQ reminder: ${(err as Error).message}`);
      }
    }

    return task;
  }

  async update(userId: string, id: string, dto: UpdateTaskDto) {
    const existing = await this.prisma.task.findFirst({
      where: { id, application: { userId } },
    });
    if (!existing) throw new NotFoundException('Task not found');

    return this.prisma.task.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.dueAt !== undefined ? { dueAt: new Date(dto.dueAt) } : {}),
        ...(dto.done !== undefined ? { done: dto.done } : {}),
      },
    });
  }

  async remove(userId: string, id: string) {
    const existing = await this.prisma.task.findFirst({
      where: { id, application: { userId } },
    });
    if (!existing) throw new NotFoundException('Task not found');
    await this.prisma.task.delete({ where: { id } });
    return { deleted: true, id };
  }

  async generateICS(userId: string, id: string): Promise<{ filename: string; content: string }> {
    const task = await this.prisma.task.findFirst({
      where: { id, application: { userId } },
      include: { application: { include: { company: true } } },
    });
    if (!task) throw new NotFoundException('Task not found');

    const companyLabel = task.application.company?.name ? ` @ ${task.application.company.name}` : '';
    const content = buildTaskICS({
      title: `${task.title} (${task.application.roleTitle}${companyLabel})`,
      description: `Job Application Task for ${task.application.roleTitle}${companyLabel}`,
      dueAt: task.dueAt,
      url: task.application.url,
    });

    return {
      filename: `task-${task.id}.ics`,
      content,
    };
  }
}
