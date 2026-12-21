import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, Query, UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiQuery } from '@nestjs/swagger';
import { RulesService } from './rules.service';
import { CreateRuleDto } from './dto/create-rule.dto';
import { UpdateRuleDto } from './dto/update-rule.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Rules')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('rules')
export class RulesController {
  constructor(private rules: RulesService) {}

  // ─── GET /rules ──────────────────────────────────────────────
  // CLIENT: ve solo sus reglas (no defaults)
  // ADMIN:  si manda ?tenantId=xxx ve las del tenant
  @Get()
  @ApiQuery({ name: 'tenantId', required: false, description: 'Solo ADMIN: ver reglas de otro tenant' })
  findAll(
    @CurrentUser() user: { tenantId: string; role: string },
    @Query('tenantId') queryTenantId?: string,
  ) {
    const tenantId = user.role === 'ADMIN' && queryTenantId
      ? queryTenantId
      : user.tenantId;
    return this.rules.findAll(tenantId);
  }

  // ─── GET /rules/defaults ─────────────────────────────────────
  // Solo ADMIN: reglas por defecto
  @Get('defaults')
  @Roles('ADMIN' as any)
  findDefaults() {
    return this.rules.findDefaults();
  }

  // ─── GET /rules/:id ──────────────────────────────────────────
  @Get(':id')
  findOne(
    @CurrentUser() user: { tenantId: string; role: string },
    @Param('id') id: string,
    @Query('tenantId') queryTenantId?: string,
  ) {
    const tenantId = user.role === 'ADMIN' && queryTenantId
      ? queryTenantId
      : user.tenantId;
    return this.rules.findOne(tenantId, id);
  }

  // ─── POST /rules ─────────────────────────────────────────────
  // CLIENT: crea en su tenant
  // ADMIN:  si manda ?tenantId=xxx crea en ese tenant
  @Post()
  create(
    @CurrentUser() user: { tenantId: string; role: string },
    @Body() dto: CreateRuleDto,
    @Query('tenantId') queryTenantId?: string,
  ) {
    const tenantId = user.role === 'ADMIN' && queryTenantId
      ? queryTenantId
      : user.tenantId;
    return this.rules.create(tenantId, dto);
  }

  // ─── POST /rules/defaults ────────────────────────────────────
  // Solo ADMIN: crear regla por defecto
  @Post('defaults')
  @Roles('ADMIN' as any)
  createDefault(
    @CurrentUser('tenantId') adminTenantId: string,
    @Body() dto: CreateRuleDto,
  ) {
    return this.rules.createDefault(adminTenantId, dto);
  }

  // ─── PATCH /rules/defaults/:id ───────────────────────────────
  @Patch('defaults/:id')
  @Roles('ADMIN' as any)
  updateDefault(@Param('id') id: string, @Body() dto: UpdateRuleDto) {
    return this.rules.updateDefault(id, dto);
  }

  // ─── DELETE /rules/defaults/:id ──────────────────────────────
  @Delete('defaults/:id')
  @Roles('ADMIN' as any)
  removeDefault(@Param('id') id: string) {
    return this.rules.removeDefault(id);
  }

  // ─── POST /rules/deploy/:tenantId ────────────────────────────
  // Solo ADMIN: copiar todas las defaults activas a un tenant
  @Post('deploy/:tenantId')
  @Roles('ADMIN' as any)
  deployToTenant(@Param('tenantId') targetTenantId: string) {
    return this.rules.deployToTenant(targetTenantId);
  }

  // ─── PATCH /rules/:id ────────────────────────────────────────
  @Patch(':id')
  update(
    @CurrentUser() user: { tenantId: string; role: string },
    @Param('id') id: string,
    @Body() dto: UpdateRuleDto,
    @Query('tenantId') queryTenantId?: string,
  ) {
    const tenantId = user.role === 'ADMIN' && queryTenantId
      ? queryTenantId
      : user.tenantId;
    return this.rules.update(tenantId, id, dto);
  }

  // ─── DELETE /rules/:id ───────────────────────────────────────
  @Delete(':id')
  remove(
    @CurrentUser() user: { tenantId: string; role: string },
    @Param('id') id: string,
    @Query('tenantId') queryTenantId?: string,
  ) {
    const tenantId = user.role === 'ADMIN' && queryTenantId
      ? queryTenantId
      : user.tenantId;
    return this.rules.remove(tenantId, id);
  }
}
