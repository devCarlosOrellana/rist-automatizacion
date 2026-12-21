import {
  Controller, Get, Post, Patch, Delete, Param, Body, UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreateModelDto } from './dto/create-model.dto';
import { UpdateModelDto } from './dto/update-model.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Products')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('products')
export class ProductsController {
  constructor(private products: ProductsService) {}

  @Get()
  findAll(@CurrentUser('tenantId') tenantId: string) {
    return this.products.findAll(tenantId);
  }

  @Get(':id')
  findOne(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
  ) {
    return this.products.findOne(tenantId, id);
  }

  @Get(':slug/prices')
  getPrices(
    @CurrentUser('tenantId') tenantId: string,
    @Param('slug') slug: string,
  ) {
    return this.products.getPriceText(tenantId, slug);
  }

  @Post()
  create(
    @CurrentUser('tenantId') tenantId: string,
    @Body() dto: CreateProductDto,
  ) {
    return this.products.create(tenantId, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.products.update(tenantId, id, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
  ) {
    return this.products.remove(tenantId, id);
  }

  // ─── Modelos ──────────────────────────────────────
  @Post(':productId/models')
  createModel(
    @CurrentUser('tenantId') tenantId: string,
    @Param('productId') productId: string,
    @Body() dto: CreateModelDto,
  ) {
    return this.products.createModel(tenantId, productId, dto);
  }

  @Patch(':productId/models/:modelId')
  updateModel(
    @CurrentUser('tenantId') tenantId: string,
    @Param('productId') productId: string,
    @Param('modelId') modelId: string,
    @Body() dto: UpdateModelDto,
  ) {
    return this.products.updateModel(tenantId, productId, modelId, dto);
  }

  @Delete(':productId/models/:modelId')
  removeModel(
    @CurrentUser('tenantId') tenantId: string,
    @Param('productId') productId: string,
    @Param('modelId') modelId: string,
  ) {
    return this.products.removeModel(tenantId, productId, modelId);
  }
}
