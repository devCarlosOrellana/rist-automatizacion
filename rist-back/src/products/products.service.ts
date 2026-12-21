import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreateModelDto } from './dto/create-model.dto';
import { UpdateModelDto } from './dto/update-model.dto';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  // ─── Productos ────────────────────────────────────
  async findAll(tenantId: string) {
    return this.prisma.product.findMany({
      where: { tenantId },
      include: {
        models: { orderBy: { order: 'asc' } },
        packages: {
          include: { files: { orderBy: { order: 'asc' } } },
        },
      },
      orderBy: { order: 'asc' },
    });
  }

  async findOne(tenantId: string, id: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, tenantId },
      include: {
        models: { orderBy: { order: 'asc' } },
        packages: {
          include: { files: { orderBy: { order: 'asc' } } },
        },
      },
    });
    if (!product) throw new NotFoundException('Producto no encontrado');
    return product;
  }

  async create(tenantId: string, dto: CreateProductDto) {
    console.log('Creating product with data:', { ...dto, tenantId });
    console.log('DTO:', dto);
    console.log('Class:', CreateProductDto);
    return this.prisma.product.create({
      data: { ...dto, tenantId },
      include: { models: true },
    });
  }

  async update(tenantId: string, id: string, dto: UpdateProductDto) {
    await this.findOne(tenantId, id);
    return this.prisma.product.update({
      where: { id },
      data: dto,
      include: { models: true },
    });
  }

  async remove(tenantId: string, id: string) {
    await this.findOne(tenantId, id);
    return this.prisma.product.delete({ where: { id } });
  }

  // ─── Modelos de producto ──────────────────────────
  async createModel(tenantId: string, productId: string, dto: CreateModelDto) {
    await this.findOne(tenantId, productId);
    return this.prisma.productModel.create({
      data: { ...dto, productId },
    });
  }

  async updateModel(tenantId: string, productId: string, modelId: string, dto: UpdateModelDto) {
    await this.findOne(tenantId, productId);
    return this.prisma.productModel.update({
      where: { id: modelId },
      data: dto,
    });
  }

  async removeModel(tenantId: string, productId: string, modelId: string) {
    await this.findOne(tenantId, productId);
    return this.prisma.productModel.delete({ where: { id: modelId } });
  }

  /** Texto formateado de precios para el asistente */
  async getPriceText(tenantId: string, productSlug: string) {
    const product = await this.prisma.product.findFirst({
      where: { tenantId, slug: productSlug, active: true },
      include: { models: { where: { active: true }, orderBy: { order: 'asc' } } },
    });
    if (!product) return null;

    const lines = product.models.map((m) => {
      let line = `• ${m.name}: $${m.price}`;
      if (m.cashPrice) line += ` (efectivo: $${m.cashPrice})`;
      if (m.creditPrice) line += ` (crédito: $${m.creditPrice})`;
      if (m.stock <= 0) line += ' [AGOTADO]';
      return line;
    });

    return { product: product.name, models: lines.join('\n') };
  }
}
