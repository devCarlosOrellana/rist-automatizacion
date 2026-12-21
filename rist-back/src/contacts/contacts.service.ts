import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';

@Injectable()
export class ContactsService {
  constructor(private prisma: PrismaService) {}

  async findAll(tenantId: string, status?: string) {
    return this.prisma.contact.findMany({
      where: {
        tenantId,
        ...(status ? { status } : {}),
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findOne(tenantId: string, id: string) {
    const contact = await this.prisma.contact.findFirst({
      where: { id, tenantId },
      include: { appointments: true },
    });
    if (!contact) throw new NotFoundException('Contacto no encontrado');
    return contact;
  }

  async findByName(tenantId: string, name: string) {
    return this.prisma.contact.findUnique({
      where: { tenantId_name: { tenantId, name } },
    });
  }

  async create(tenantId: string, dto: CreateContactDto) {
    return this.prisma.contact.create({
      data: { ...dto, tenantId },
    });
  }

  async update(tenantId: string, id: string, dto: UpdateContactDto) {
    await this.findOne(tenantId, id);
    return this.prisma.contact.update({ where: { id }, data: dto });
  }

  async upsertByName(tenantId: string, dto: CreateContactDto) {
    return this.prisma.contact.upsert({
      where: { tenantId_name: { tenantId, name: dto.name } },
      create: { ...dto, tenantId },
      update: dto,
    });
  }

  async remove(tenantId: string, id: string) {
    await this.findOne(tenantId, id);
    return this.prisma.contact.delete({ where: { id } });
  }

  /** Contactos para levanta muertos */
  async findForLevanta(tenantId: string) {
    const now = new Date();
    return this.prisma.contact.findMany({
      where: {
        tenantId,
        status: { in: ['dead', 'levanta'] },
        OR: [{ lmNo: null }, { lmNo: { lt: now } }],
      },
      orderBy: { lastIncoming: 'asc' },
    });
  }

  /** Estadísticas rápidas */
  async stats(tenantId: string) {
    const [total, nuevo, attending, hot, closed, dead] = await Promise.all([
      this.prisma.contact.count({ where: { tenantId } }),
      this.prisma.contact.count({ where: { tenantId, status: 'new' } }),
      this.prisma.contact.count({ where: { tenantId, status: 'attending' } }),
      this.prisma.contact.count({ where: { tenantId, status: 'hot' } }),
      this.prisma.contact.count({ where: { tenantId, status: 'closed' } }),
      this.prisma.contact.count({ where: { tenantId, status: 'dead' } }),
    ]);
    return { total, nuevo, attending, hot, closed, dead };
  }
}
