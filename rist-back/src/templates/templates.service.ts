import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTemplateDto } from './dto/create-template.dto';
import { UpdateTemplateDto } from './dto/update-template.dto';

@Injectable()
export class TemplatesService {
  constructor(private prisma: PrismaService) {}

  // ─── Listar plantillas de un tenant (filtro por step opcional) ──
  async findAll(tenantId: string, step?: string) {
    return this.prisma.template.findMany({
      where: {
        tenantId,
        isDefault: false,
        ...(step ? { step } : {}),
      },
      orderBy: [{ step: 'asc' }, { order: 'asc' }],
    });
  }

  // ─── Listar plantillas por defecto del admin ───────────────────
  async findDefaults(step?: string) {
    return this.prisma.template.findMany({
      where: {
        isDefault: true,
        ...(step ? { step } : {}),
      },
      orderBy: [{ step: 'asc' }, { order: 'asc' }],
    });
  }

  async findOne(tenantId: string, id: string) {
    const t = await this.prisma.template.findFirst({
      where: { id, tenantId },
    });
    if (!t) throw new NotFoundException('Plantilla no encontrada');
    return t;
  }

  // ─── Buscar un default por id (sin restricción de tenant) ──────
  async findOneDefault(id: string) {
    const t = await this.prisma.template.findFirst({
      where: { id, isDefault: true },
    });
    if (!t) throw new NotFoundException('Plantilla por defecto no encontrada');
    return t;
  }

  /** Obtener una plantilla al azar para un paso + producto (para el bot) */
  async getForStep(tenantId: string, step: string, product?: string) {
    const templates = await this.prisma.template.findMany({
      where: {
        tenantId,
        step,
        active: true,
        isDefault: false,
        OR: [{ product: null }, ...(product ? [{ product }] : [])],
      },
    });
    if (!templates.length) return null;
    return templates[Math.floor(Math.random() * templates.length)];
  }

  async create(tenantId: string, dto: CreateTemplateDto) {
    return this.prisma.template.create({ data: { ...dto, tenantId } });
  }

  // ─── Crear plantilla default (admin) ───────────────────────────
  async createDefault(adminTenantId: string, dto: CreateTemplateDto) {
    return this.prisma.template.create({
      data: {
        ...dto,
        tenantId: adminTenantId,
        isDefault: true,
      },
    });
  }

  async update(tenantId: string, id: string, dto: UpdateTemplateDto) {
    await this.findOne(tenantId, id);
    return this.prisma.template.update({ where: { id }, data: dto });
  }

  // ─── Actualizar plantilla default ──────────────────────────────
  async updateDefault(id: string, dto: UpdateTemplateDto) {
    await this.findOneDefault(id);
    return this.prisma.template.update({ where: { id }, data: dto });
  }

  async remove(tenantId: string, id: string) {
    await this.findOne(tenantId, id);
    return this.prisma.template.delete({ where: { id } });
  }

  // ─── Eliminar plantilla default ────────────────────────────────
  async removeDefault(id: string) {
    await this.findOneDefault(id);
    return this.prisma.template.delete({ where: { id } });
  }

  // ─── Copiar defaults a un tenant ───────────────────────────────
  async deployToTenant(targetTenantId: string) {
    const defaults = await this.prisma.template.findMany({
      where: { isDefault: true, active: true },
    });

    if (!defaults.length) {
      return { deployed: 0, message: 'No hay plantillas por defecto activas' };
    }

    // Crear copias en el tenant destino
    const created = await this.prisma.template.createMany({
      data: defaults.map((d) => ({
        tenantId: targetTenantId,
        step: d.step,
        product: d.product,
        content: d.content,
        order: d.order,
        active: true,
        isDefault: false,
      })),
    });

    return { deployed: created.count, message: `${created.count} plantillas copiadas` };
  }
}
