import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';

@Injectable()
export class AppointmentsService {
  constructor(private prisma: PrismaService) {}

  async findAll(tenantId: string) {
    return this.prisma.appointment.findMany({
      where: { tenantId },
      include: { contact: { select: { name: true, phone: true } } },
      orderBy: { date: 'asc' },
    });
  }

  async findUpcoming(tenantId: string) {
    return this.prisma.appointment.findMany({
      where: {
        tenantId,
        date: { gte: new Date() },
        status: { in: ['scheduled', 'confirmed'] },
      },
      include: { contact: { select: { name: true, phone: true } } },
      orderBy: { date: 'asc' },
    });
  }

  async findOne(tenantId: string, id: string) {
    const a = await this.prisma.appointment.findFirst({
      where: { id, tenantId },
      include: { contact: true },
    });
    if (!a) throw new NotFoundException('Cita no encontrada');
    return a;
  }

  async create(tenantId: string, dto: CreateAppointmentDto) {
    return this.prisma.appointment.create({
      data: { ...dto, tenantId },
    });
  }

  async update(tenantId: string, id: string, dto: UpdateAppointmentDto) {
    await this.findOne(tenantId, id);
    return this.prisma.appointment.update({ where: { id }, data: dto });
  }

  async remove(tenantId: string, id: string) {
    await this.findOne(tenantId, id);
    return this.prisma.appointment.delete({ where: { id } });
  }
}
