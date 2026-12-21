import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { UpdateSessionDto } from './dto/update-session.dto';

@Injectable()
export class SessionsService {
  constructor(private prisma: PrismaService) {}

  async findAll(tenantId: string) {
    return this.prisma.whatsAppSession.findMany({
      where: { tenantId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findOne(tenantId: string, id: string) {
    const s = await this.prisma.whatsAppSession.findFirst({ where: { id, tenantId } });
    if (!s) throw new NotFoundException('Sesión no encontrada');
    return s;
  }

  async create(tenantId: string, dto: CreateSessionDto) {
    return this.prisma.whatsAppSession.create({ data: { ...dto, tenantId } });
  }

  async update(tenantId: string, id: string, dto: UpdateSessionDto) {
    await this.findOne(tenantId, id);
    return this.prisma.whatsAppSession.update({ where: { id }, data: dto });
  }

  async ping(tenantId: string, id: string) {
    await this.findOne(tenantId, id);
    return this.prisma.whatsAppSession.update({
      where: { id },
      data: { lastPing: new Date(), status: 'connected' },
    });
  }

  async remove(tenantId: string, id: string) {
    await this.findOne(tenantId, id);
    return this.prisma.whatsAppSession.delete({ where: { id } });
  }
}
