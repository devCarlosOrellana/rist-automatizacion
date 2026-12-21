import {
  Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiQuery } from '@nestjs/swagger';
import { PackagesService } from './packages.service';
import { CreatePackageDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';
import { CreateMediaFileDto } from './dto/create-media-file.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Packages')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('packages')
export class PackagesController {
  constructor(private packages: PackagesService) {}

  @Get()
  @ApiQuery({ name: 'type', required: false })
  findAll(@CurrentUser('tenantId') tenantId: string, @Query('type') type?: string) {
    return this.packages.findAll(tenantId, type);
  }

  @Get(':id')
  findOne(@CurrentUser('tenantId') tenantId: string, @Param('id') id: string) {
    return this.packages.findOne(tenantId, id);
  }

  @Post()
  create(@CurrentUser('tenantId') tenantId: string, @Body() dto: CreatePackageDto) {
    return this.packages.create(tenantId, dto);
  }

  @Patch(':id')
  update(@CurrentUser('tenantId') tenantId: string, @Param('id') id: string, @Body() dto: UpdatePackageDto) {
    return this.packages.update(tenantId, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser('tenantId') tenantId: string, @Param('id') id: string) {
    return this.packages.remove(tenantId, id);
  }

  // ─── MediaFile endpoints ────────────────────────────
  @Post(':id/files')
  addFile(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body() dto: CreateMediaFileDto,
  ) {
    return this.packages.addFile(tenantId, id, dto);
  }

  @Delete(':id/files/:fileId')
  removeFile(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @Param('fileId') fileId: string,
  ) {
    return this.packages.removeFile(tenantId, id, fileId);
  }

  @Get('by-product/:productId')
  findByProduct(
    @CurrentUser('tenantId') tenantId: string,
    @Param('productId') productId: string,
  ) {
    return this.packages.findByProduct(tenantId, productId);
  }
}
