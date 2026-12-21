import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { v4 as uuid } from 'uuid';

@Injectable()
export class TenantsService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.tenant.findMany({
      include: { _count: { select: { contacts: true, users: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id },
      include: {
        users: { select: { id: true, email: true, name: true, role: true } },
        _count: {
          select: { contacts: true, products: true, sessions: true },
        },
      },
    });
    if (!tenant) throw new NotFoundException('Tenant no encontrado');
    return tenant;
  }

  async create(dto: CreateTenantDto) {
    return this.prisma.tenant.create({
      data: {
        ...dto,
        token: dto.token || this.generateToken(),
      },
    });
  }

  async update(id: string, dto: UpdateTenantDto) {
    await this.findOne(id);
    return this.prisma.tenant.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.tenant.delete({ where: { id } });
  }

  async regenerateToken(id: string) {
    await this.findOne(id);
    const token = this.generateToken();
    return this.prisma.tenant.update({
      where: { id },
      data: { token },
    });
  }

  private generateToken(): string {
    return `rist_${uuid().replace(/-/g, '')}`;
  }
}
