import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, Query, UseGuards, ForbiddenException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiQuery } from '@nestjs/swagger';
import { TemplatesService } from './templates.service';
import { CreateTemplateDto } from './dto/create-template.dto';
import { UpdateTemplateDto } from './dto/update-template.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Templates')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('templates')
export class TemplatesController {
  constructor(private templates: TemplatesService) {}

  // ─── GET /templates ───────────────────────────────────────────
  // CLIENT: ve solo sus plantillas (no defaults)
  // ADMIN:  si manda ?tenantId=xxx ve las del tenant,
  //         si no, ve las de su propio tenant
  @Get()
  @ApiQuery({ name: 'step', required: false })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Solo ADMIN: ver plantillas de otro tenant' })
  findAll(
    @CurrentUser() user: { tenantId: string; role: string },
    @Query('step') step?: string,
    @Query('tenantId') queryTenantId?: string,
  ) {
    const tenantId = user.role === 'ADMIN' && queryTenantId
      ? queryTenantId
      : user.tenantId;
    return this.templates.findAll(tenantId, step);
  }

  // ─── GET /templates/defaults ──────────────────────────────────
  // Solo ADMIN: plantillas por defecto
  @Get('defaults')
  @Roles('ADMIN' as any)
  @ApiQuery({ name: 'step', required: false })
  findDefaults(@Query('step') step?: string) {
    return this.templates.findDefaults(step);
  }

  // ─── GET /templates/:id ───────────────────────────────────────
  @Get(':id')
  findOne(
    @CurrentUser() user: { tenantId: string; role: string },
    @Param('id') id: string,
    @Query('tenantId') queryTenantId?: string,
  ) {
    const tenantId = user.role === 'ADMIN' && queryTenantId
      ? queryTenantId
      : user.tenantId;
    return this.templates.findOne(tenantId, id);
  }

  // ─── POST /templates ──────────────────────────────────────────
  // CLIENT: crea en su tenant
  // ADMIN:  si manda ?tenantId=xxx crea en ese tenant
  @Post()
  create(
    @CurrentUser() user: { tenantId: string; role: string },
    @Body() dto: CreateTemplateDto,
    @Query('tenantId') queryTenantId?: string,
  ) {
    const tenantId = user.role === 'ADMIN' && queryTenantId
      ? queryTenantId
      : user.tenantId;
    return this.templates.create(tenantId, dto);
  }

  // ─── POST /templates/defaults ─────────────────────────────────
  // Solo ADMIN: crear plantilla por defecto
  @Post('defaults')
  @Roles('ADMIN' as any)
  createDefault(
    @CurrentUser('tenantId') adminTenantId: string,
    @Body() dto: CreateTemplateDto,
  ) {
    return this.templates.createDefault(adminTenantId, dto);
  }

  // ─── PATCH /templates/defaults/:id ────────────────────────────
  @Patch('defaults/:id')
  @Roles('ADMIN' as any)
  updateDefault(@Param('id') id: string, @Body() dto: UpdateTemplateDto) {
    return this.templates.updateDefault(id, dto);
  }

  // ─── DELETE /templates/defaults/:id ───────────────────────────
  @Delete('defaults/:id')
  @Roles('ADMIN' as any)
  removeDefault(@Param('id') id: string) {
    return this.templates.removeDefault(id);
  }

  // ─── POST /templates/deploy/:tenantId ─────────────────────────
  // Solo ADMIN: copiar todas las defaults activas a un tenant
  @Post('deploy/:tenantId')
  @Roles('ADMIN' as any)
  deployToTenant(@Param('tenantId') targetTenantId: string) {
    return this.templates.deployToTenant(targetTenantId);
  }

  // ─── PATCH /templates/:id ─────────────────────────────────────
  @Patch(':id')
  update(
    @CurrentUser() user: { tenantId: string; role: string },
    @Param('id') id: string,
    @Body() dto: UpdateTemplateDto,
    @Query('tenantId') queryTenantId?: string,
  ) {
    const tenantId = user.role === 'ADMIN' && queryTenantId
      ? queryTenantId
      : user.tenantId;
    return this.templates.update(tenantId, id, dto);
  }

  // ─── DELETE /templates/:id ────────────────────────────────────
  @Delete(':id')
  remove(
    @CurrentUser() user: { tenantId: string; role: string },
    @Param('id') id: string,
    @Query('tenantId') queryTenantId?: string,
  ) {
    const tenantId = user.role === 'ADMIN' && queryTenantId
      ? queryTenantId
      : user.tenantId;
    return this.templates.remove(tenantId, id);
  }
}
