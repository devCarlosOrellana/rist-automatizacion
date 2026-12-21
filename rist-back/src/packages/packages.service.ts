import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePackageDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';
import { CreateMediaFileDto } from './dto/create-media-file.dto';

@Injectable()
export class PackagesService {
  constructor(private prisma: PrismaService) {}

  async findAll(tenantId: string, type?: string) {
    return this.prisma.package.findMany({
      where: { tenantId, ...(type ? { type } : {}) },
      include: {
        files: { orderBy: { order: 'asc' } },
        product: { select: { name: true } },
      },
    });
  }

  async findOne(tenantId: string, id: string) {
    const p = await this.prisma.package.findFirst({
      where: { id, tenantId },
      include: { files: { orderBy: { order: 'asc' } }, product: true },
    });
    if (!p) throw new NotFoundException('Paquete no encontrado');
    return p;
  }

  async create(tenantId: string, dto: CreatePackageDto) {
    return this.prisma.package.create({
      data: { ...dto, tenantId },
      include: { files: true },
    });
  }

  async update(tenantId: string, id: string, dto: UpdatePackageDto) {
    await this.findOne(tenantId, id);
    return this.prisma.package.update({ where: { id }, data: dto });
  }

  async remove(tenantId: string, id: string) {
    await this.findOne(tenantId, id);
    return this.prisma.package.delete({ where: { id } });
  }

  // ─── MediaFile management ─────────────────────────
  async addFile(tenantId: string, packageId: string, dto: CreateMediaFileDto) {
    await this.findOne(tenantId, packageId);
    return this.prisma.mediaFile.create({
      data: { ...dto, packageId },
    });
  }

  async removeFile(tenantId: string, packageId: string, fileId: string) {
    await this.findOne(tenantId, packageId);
    const file = await this.prisma.mediaFile.findFirst({
      where: { id: fileId, packageId },
    });
    if (!file) throw new NotFoundException('Archivo no encontrado');

    // Intentar eliminar el archivo físico
    try {
      const { unlinkSync } = require('fs');
      const { join } = require('path');
      const fullPath = join(process.cwd(), file.path);
      unlinkSync(fullPath);
    } catch {
      // Si no se puede eliminar el archivo físico, seguir igual
    }

    return this.prisma.mediaFile.delete({ where: { id: fileId } });
  }

  async findByProduct(tenantId: string, productId: string) {
    return this.prisma.package.findMany({
      where: { tenantId, productId },
      include: {
        files: { orderBy: { order: 'asc' } },
      },
    });
  }
}
