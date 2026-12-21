import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRuleDto } from './dto/create-rule.dto';
import { UpdateRuleDto } from './dto/update-rule.dto';

@Injectable()
export class RulesService {
  constructor(private prisma: PrismaService) {}

  // ─── Listar reglas de un tenant (sin defaults) ─────────────
  async findAll(tenantId: string) {
    return this.prisma.rule.findMany({
      where: { tenantId, isDefault: false },
      orderBy: { key: 'asc' },
    });
  }

  // ─── Listar reglas por defecto del admin ────────────────────
  async findDefaults() {
    return this.prisma.rule.findMany({
      where: { isDefault: true },
      orderBy: { key: 'asc' },
    });
  }

  async findByKey(tenantId: string, key: string) {
    return this.prisma.rule.findUnique({
      where: { tenantId_key: { tenantId, key } },
    });
  }

  async findOne(tenantId: string, id: string) {
    const r = await this.prisma.rule.findFirst({ where: { id, tenantId } });
    if (!r) throw new NotFoundException('Regla no encontrada');
    return r;
  }

  // ─── Buscar un default por id (sin restricción de tenant) ───
  async findOneDefault(id: string) {
    const r = await this.prisma.rule.findFirst({
      where: { id, isDefault: true },
    });
    if (!r) throw new NotFoundException('Regla por defecto no encontrada');
    return r;
  }

  async create(tenantId: string, dto: CreateRuleDto) {
    const existing = await this.prisma.rule.findUnique({
      where: { tenantId_key: { tenantId, key: dto.key } },
    });
    if (existing) {
      throw new ConflictException(`Ya existe una regla con la clave "${dto.key}" en este tenant`);
    }
    return this.prisma.rule.create({ data: { ...dto, tenantId } });
  }

  // ─── Crear regla default (admin) ────────────────────────────
  async createDefault(adminTenantId: string, dto: CreateRuleDto) {
    // Verificar si ya existe una regla con esa key en el tenant admin
    const existing = await this.prisma.rule.findUnique({
      where: { tenantId_key: { tenantId: adminTenantId, key: dto.key } },
    });
    if (existing) {
      if (existing.isDefault) {
        throw new ConflictException(`Ya existe una regla por defecto con la clave "${dto.key}"`);
      }
      // Si existe como regla regular, convertirla a default
      return this.prisma.rule.update({
        where: { id: existing.id },
        data: { ...dto, isDefault: true },
      });
    }

    return this.prisma.rule.create({
      data: {
        ...dto,
        tenantId: adminTenantId,
        isDefault: true,
      },
    });
  }

  async update(tenantId: string, id: string, dto: UpdateRuleDto) {
    await this.findOne(tenantId, id);
    return this.prisma.rule.update({ where: { id }, data: dto });
  }

  // ─── Actualizar regla default ───────────────────────────────
  async updateDefault(id: string, dto: UpdateRuleDto) {
    await this.findOneDefault(id);
    return this.prisma.rule.update({ where: { id }, data: dto });
  }

  async remove(tenantId: string, id: string) {
    await this.findOne(tenantId, id);
    return this.prisma.rule.delete({ where: { id } });
  }

  // ─── Eliminar regla default ─────────────────────────────────
  async removeDefault(id: string) {
    await this.findOneDefault(id);
    return this.prisma.rule.delete({ where: { id } });
  }

  // ─── Copiar defaults a un tenant ────────────────────────────
  async deployToTenant(targetTenantId: string) {
    const defaults = await this.prisma.rule.findMany({
      where: { isDefault: true, active: true },
    });

    if (!defaults.length) {
      return { deployed: 0, message: 'No hay reglas por defecto activas' };
    }

    let deployed = 0;

    for (const d of defaults) {
      // Buscar si ya existe CUALQUIER regla con esa key en el tenant
      const existing = await this.prisma.rule.findUnique({
        where: { tenantId_key: { tenantId: targetTenantId, key: d.key } },
      });

      if (existing) {
        // Si es el mismo registro del default (deploy al tenant del admin), saltar
        if (existing.id === d.id) {
          continue;
        }
        // Si es un registro fantasma (isDefault: true en tenant cliente),
        // convertirlo a regla propia del tenant
        if (existing.isDefault) {
          await this.prisma.rule.update({
            where: { id: existing.id },
            data: { value: d.value, active: d.active, isDefault: false },
          });
          deployed++;
          continue;
        }
        // Si es una regla propia (isDefault: false), el tenant ya la tiene — saltar
        continue;
      }

      // No existe — crear como regla propia del tenant
      await this.prisma.rule.create({
        data: {
          tenantId: targetTenantId,
          key: d.key,
          value: d.value,
          active: d.active,
          isDefault: false,
        },
      });
      deployed++;
    }

    if (deployed === 0) {
      return { deployed: 0, message: 'El tenant ya tiene todas las reglas' };
    }

    return { deployed, message: `${deployed} reglas copiadas` };
  }
}
