import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CompaniesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(userId: string) {
    return this.prisma.company.findMany({
      include: {
        _count: {
          select: {
            roles: { where: { userId } },
            contacts: { where: { userId } },
          },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  upsert(body: { name: string; website?: string; location?: string; notes?: string }) {
    const name = body.name.trim();
    return this.prisma.company.upsert({
      where: { name },
      update: {
        ...(body.website !== undefined ? { website: body.website } : {}),
        ...(body.location !== undefined ? { location: body.location } : {}),
        ...(body.notes !== undefined ? { notes: body.notes } : {}),
      },
      create: {
        name,
        website: body.website || null,
        location: body.location || null,
        notes: body.notes || null,
      },
    });
  }
}
