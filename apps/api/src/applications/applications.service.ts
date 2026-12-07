import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Stage } from '@prisma/client';
import { computeMatchScore, extractSkillsLocally } from '../common/skills.util';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateApplicationDto,
  UpdateApplicationDto,
  UpdateStageDto,
} from './dto/application.dto';

@Injectable()
export class ApplicationsService {
  constructor(private readonly prisma: PrismaService) {}

  private async resolveCompanyId(companyId?: string, companyName?: string): Promise<string | null> {
    if (companyId) return companyId;
    const trimmed = companyName?.trim();
    if (!trimmed) return null;
    const company = await this.prisma.company.upsert({
      where: { name: trimmed },
      update: {},
      create: { name: trimmed },
    });
    return company.id;
  }

  async findAll(userId: string, query?: { q?: string; stage?: Stage; tag?: string }) {
    const where: Prisma.ApplicationWhereInput = { userId };

    if (query?.stage) {
      where.stage = query.stage;
    }
    if (query?.tag) {
      where.tags = { has: query.tag };
    }
    if (query?.q?.trim()) {
      const search = query.q.trim();
      where.OR = [
        { roleTitle: { contains: search, mode: 'insensitive' } },
        { location: { contains: search, mode: 'insensitive' } },
        { source: { contains: search, mode: 'insensitive' } },
        { company: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    return this.prisma.application.findMany({
      where,
      include: {
        company: true,
        _count: { select: { tasks: true, docs: true, notes: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findOne(userId: string, id: string) {
    const app = await this.prisma.application.findFirst({
      where: { id, userId },
      include: {
        company: { include: { contacts: { where: { userId } } } },
        tasks: { orderBy: { dueAt: 'asc' } },
        docs: { orderBy: { createdAt: 'desc' } },
        notes: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!app) throw new NotFoundException('Application not found');
    return app;
  }

  async create(userId: string, dto: CreateApplicationDto) {
    const companyId = await this.resolveCompanyId(dto.companyId, dto.companyName);
    const skills =
      dto.skills && dto.skills.length > 0
        ? dto.skills
        : dto.jdText
          ? await this.fetchKeywords(dto.jdText)
          : [];

    return this.prisma.application.create({
      data: {
        userId,
        companyId,
        roleTitle: dto.roleTitle.trim(),
        location: dto.location?.trim() || null,
        source: dto.source?.trim() || null,
        url: dto.url?.trim() || null,
        salaryNote: dto.salaryNote?.trim() || null,
        stage: dto.stage || Stage.SAVED,
        statusNote: dto.statusNote?.trim() || null,
        jdText: dto.jdText || null,
        skills,
        tags: dto.tags || [],
      },
      include: { company: true },
    });
  }

  async update(userId: string, id: string, dto: UpdateApplicationDto) {
    await this.assertOwnership(userId, id);
    const companyId = dto.companyName
      ? await this.resolveCompanyId(undefined, dto.companyName)
      : undefined;

    return this.prisma.application.update({
      where: { id },
      data: {
        ...(dto.roleTitle !== undefined ? { roleTitle: dto.roleTitle.trim() } : {}),
        ...(companyId !== undefined ? { companyId } : {}),
        ...(dto.location !== undefined ? { location: dto.location } : {}),
        ...(dto.source !== undefined ? { source: dto.source } : {}),
        ...(dto.url !== undefined ? { url: dto.url } : {}),
        ...(dto.salaryNote !== undefined ? { salaryNote: dto.salaryNote } : {}),
        ...(dto.stage !== undefined ? { stage: dto.stage } : {}),
        ...(dto.statusNote !== undefined ? { statusNote: dto.statusNote } : {}),
        ...(dto.jdText !== undefined ? { jdText: dto.jdText } : {}),
        ...(dto.skills !== undefined ? { skills: dto.skills } : {}),
        ...(dto.tags !== undefined ? { tags: dto.tags } : {}),
      },
      include: { company: true },
    });
  }

  async updateStage(userId: string, id: string, dto: UpdateStageDto) {
    const existing = await this.assertOwnership(userId, id);

    const updated = await this.prisma.application.update({
      where: { id },
      data: {
        stage: dto.stage,
        ...(dto.note !== undefined ? { statusNote: dto.note } : {}),
      },
      include: { company: true },
    });

    if (dto.note?.trim() || existing.stage !== dto.stage) {
      await this.prisma.note.create({
        data: {
          applicationId: id,
          content: dto.note?.trim()
            ? `Moved ${existing.stage} -> ${dto.stage}: ${dto.note.trim()}`
            : `Stage updated: ${existing.stage} -> ${dto.stage}`,
        },
      });
    }

    return updated;
  }

  async remove(userId: string, id: string) {
    await this.assertOwnership(userId, id);
    await this.prisma.application.delete({ where: { id } });
    return { deleted: true, id };
  }

  async extractSkills(userId: string, id: string) {
    const app = await this.assertOwnership(userId, id);
    const skills = await this.fetchKeywords(app.jdText || '');
    return this.prisma.application.update({
      where: { id },
      data: { skills },
      include: { company: true },
    });
  }

  async matchResume(userId: string, id: string, resumeText: string) {
    const app = await this.assertOwnership(userId, id);
    const jdSkills =
      app.skills && app.skills.length > 0
        ? app.skills
        : await this.fetchKeywords(app.jdText || '');

    const nlpUrl = process.env.NLP_URL;
    if (nlpUrl) {
      try {
        const res = await fetch(`${nlpUrl}/match`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jdText: app.jdText || '',
            resumeText,
            jdSkills,
          }),
        });
        if (res.ok) return await res.json();
      } catch {
        // Fallback to local computation when NLP microservice is offline
      }
    }

    return computeMatchScore(jdSkills, resumeText);
  }

  private async fetchKeywords(text: string): Promise<string[]> {
    if (!text.trim()) return [];
    const nlpUrl = process.env.NLP_URL;
    if (nlpUrl) {
      try {
        const res = await fetch(`${nlpUrl}/keywords`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
        });
        if (res.ok) {
          const data = (await res.json()) as { skills?: string[] };
          if (Array.isArray(data.skills)) return data.skills;
        }
      } catch {
        // Fallback to local regex extraction when NLP microservice is offline
      }
    }
    return extractSkillsLocally(text);
  }

  async assertOwnership(userId: string, id: string) {
    const app = await this.prisma.application.findFirst({ where: { id, userId } });
    if (!app) throw new NotFoundException('Application not found');
    return app;
  }
}
