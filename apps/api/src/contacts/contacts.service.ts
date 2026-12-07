import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateContactDto, UpdateContactDto } from './dto/contact.dto';

@Injectable()
export class ContactsService {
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

  findAll(userId: string) {
    return this.prisma.contact.findMany({
      where: { userId },
      include: { company: true },
      orderBy: { name: 'asc' },
    });
  }

  async create(userId: string, dto: CreateContactDto) {
    const companyId = await this.resolveCompanyId(dto.companyId, dto.companyName);
    return this.prisma.contact.create({
      data: {
        userId,
        companyId,
        name: dto.name.trim(),
        email: dto.email?.trim() || null,
        phone: dto.phone?.trim() || null,
        title: dto.title?.trim() || null,
        notes: dto.notes || null,
      },
      include: { company: true },
    });
  }

  async update(userId: string, id: string, dto: UpdateContactDto) {
    const existing = await this.prisma.contact.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundException('Contact not found');
    const companyId =
      dto.companyId || dto.companyName
        ? await this.resolveCompanyId(dto.companyId, dto.companyName)
        : undefined;

    return this.prisma.contact.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(companyId !== undefined ? { companyId } : {}),
        ...(dto.email !== undefined ? { email: dto.email } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
        ...(dto.title !== undefined ? { title: dto.title } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
      },
      include: { company: true },
    });
  }

  async remove(userId: string, id: string) {
    const existing = await this.prisma.contact.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundException('Contact not found');
    await this.prisma.contact.delete({ where: { id } });
    return { deleted: true, id };
  }
}
