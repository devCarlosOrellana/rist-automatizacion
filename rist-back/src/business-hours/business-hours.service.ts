import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBusinessHoursDto } from './dto/create-business-hours.dto';
import { UpdateBusinessHoursDto } from './dto/update-business-hours.dto';

@Injectable()
export class BusinessHoursService {
  constructor(private prisma: PrismaService) {}

  async findAll(tenantId: string) {
    return this.prisma.businessHours.findMany({
      where: { tenantId },
      orderBy: [{ location: 'asc' }, { dayOfWeek: 'asc' }],
    });
  }

  async findOne(tenantId: string, id: string) {
    const bh = await this.prisma.businessHours.findFirst({ where: { id, tenantId } });
    if (!bh) throw new NotFoundException('Horario no encontrado');
    return bh;
  }

  /** ¿Está abierto ahora? */
  async isOpen(tenantId: string, location: string = 'General') {
    const now = new Date();
    const day = now.getDay();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const bh = await this.prisma.businessHours.findUnique({
      where: { tenantId_location_dayOfWeek: { tenantId, location, dayOfWeek: day } },
    });

    if (!bh || !bh.openTime || !bh.closeTime) return { open: false, location, day };
    const open = time >= bh.openTime && time <= bh.closeTime;
    return { open, location, day, openTime: bh.openTime, closeTime: bh.closeTime };
  }

  async create(tenantId: string, dto: CreateBusinessHoursDto) {
    return this.prisma.businessHours.create({ data: { ...dto, tenantId } });
  }

  async upsert(tenantId: string, dto: CreateBusinessHoursDto) {
    return this.prisma.businessHours.upsert({
      where: {
        tenantId_location_dayOfWeek: {
          tenantId,
          location: dto.location,
          dayOfWeek: dto.dayOfWeek,
        },
      },
      create: { ...dto, tenantId },
      update: dto,
    });
  }

  async update(tenantId: string, id: string, dto: UpdateBusinessHoursDto) {
    await this.findOne(tenantId, id);
    return this.prisma.businessHours.update({ where: { id }, data: dto });
  }

  async remove(tenantId: string, id: string) {
    await this.findOne(tenantId, id);
    return this.prisma.businessHours.delete({ where: { id } });
  }
}
