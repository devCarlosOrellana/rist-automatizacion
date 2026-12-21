import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePromotionDto } from './dto/create-promotion.dto';
import { UpdatePromotionDto } from './dto/update-promotion.dto';

@Injectable()
export class PromotionsService {
  constructor(private prisma: PrismaService) {}

  async findAll(tenantId: string) {
    return this.prisma.promotion.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findActive(tenantId: string) {
    const now = new Date();
    return this.prisma.promotion.findMany({
      where: {
        tenantId,
        active: true,
        OR: [
          { startsAt: null, endsAt: null },
          { startsAt: { lte: now }, endsAt: { gte: now } },
          { startsAt: { lte: now }, endsAt: null },
          { startsAt: null, endsAt: { gte: now } },
        ],
      },
    });
  }

  async findOne(tenantId: string, id: string) {
    const p = await this.prisma.promotion.findFirst({ where: { id, tenantId } });
    if (!p) throw new NotFoundException('Promoción no encontrada');
    return p;
  }

  async create(tenantId: string, dto: CreatePromotionDto) {
    return this.prisma.promotion.create({ data: { ...dto, tenantId } });
  }

  async update(tenantId: string, id: string, dto: UpdatePromotionDto) {
    await this.findOne(tenantId, id);
    return this.prisma.promotion.update({ where: { id }, data: dto });
  }

  async remove(tenantId: string, id: string) {
    await this.findOne(tenantId, id);
    return this.prisma.promotion.delete({ where: { id } });
  }
}
