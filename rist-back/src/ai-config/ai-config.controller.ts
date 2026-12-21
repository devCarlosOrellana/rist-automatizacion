import {
  Controller, Get, Post, Patch, Delete, Param, Body, UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AiConfigService } from './ai-config.service';
import { CreateAiConfigDto } from './dto/create-ai-config.dto';
import { UpdateAiConfigDto } from './dto/update-ai-config.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

@ApiTags('AI Config')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('ai-config')
export class AiConfigController {
  constructor(private aiConfig: AiConfigService) {}

  // ─── ADMIN: listar todas las configs de IA ───────────────────
  @Get()
  @Roles(Role.ADMIN)
  findAll(@CurrentUser('tenantId') tenantId: string) {
    return this.aiConfig.findAll(tenantId);
  }

  // ─── ADMIN: ver una config ───────────────────────────────────
  @Get('chain')
  @Roles(Role.ADMIN, Role.CLIENT)
  getChain() {
    return this.aiConfig.getChain();
  }

  // ─── ADMIN: ver detalle de una config ────────────────────────
  @Get(':id')
  @Roles(Role.ADMIN)
  findOne(@CurrentUser('tenantId') tenantId: string, @Param('id') id: string) {
    return this.aiConfig.findOne(tenantId, id);
  }

  // ─── ADMIN: crear config ────────────────────────────────────
  @Post()
  @Roles(Role.ADMIN)
  create(@CurrentUser('tenantId') tenantId: string, @Body() dto: CreateAiConfigDto) {
    return this.aiConfig.create(tenantId, dto);
  }

  // ─── ADMIN: actualizar config ───────────────────────────────
  @Patch(':id')
  @Roles(Role.ADMIN)
  update(@CurrentUser('tenantId') tenantId: string, @Param('id') id: string, @Body() dto: UpdateAiConfigDto) {
    return this.aiConfig.update(tenantId, id, dto);
  }

  // ─── ADMIN: eliminar config ─────────────────────────────────
  @Delete(':id')
  @Roles(Role.ADMIN)
  remove(@CurrentUser('tenantId') tenantId: string, @Param('id') id: string) {
    return this.aiConfig.remove(tenantId, id);
  }

  // ─── ADMIN: probar conexión ─────────────────────────────────
  @Post(':id/test')
  @Roles(Role.ADMIN)
  testConnection(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body('message') message?: string,
  ) {
    return this.aiConfig.testConnection(tenantId, id, message);
  }
}
