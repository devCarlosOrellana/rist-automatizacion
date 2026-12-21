import {
  Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiQuery } from '@nestjs/swagger';
import { BusinessHoursService } from './business-hours.service';
import { CreateBusinessHoursDto } from './dto/create-business-hours.dto';
import { UpdateBusinessHoursDto } from './dto/update-business-hours.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Business Hours')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('business-hours')
export class BusinessHoursController {
  constructor(private bh: BusinessHoursService) {}

  @Get()
  findAll(@CurrentUser('tenantId') tenantId: string) {
    return this.bh.findAll(tenantId);
  }

  @Get('is-open')
  @ApiQuery({ name: 'location', required: false })
  isOpen(
    @CurrentUser('tenantId') tenantId: string,
    @Query('location') location?: string,
  ) {
    return this.bh.isOpen(tenantId, location);
  }

  @Post()
  create(@CurrentUser('tenantId') tenantId: string, @Body() dto: CreateBusinessHoursDto) {
    return this.bh.create(tenantId, dto);
  }

  @Post('upsert')
  upsert(@CurrentUser('tenantId') tenantId: string, @Body() dto: CreateBusinessHoursDto) {
    return this.bh.upsert(tenantId, dto);
  }

  @Patch(':id')
  update(@CurrentUser('tenantId') tenantId: string, @Param('id') id: string, @Body() dto: UpdateBusinessHoursDto) {
    return this.bh.update(tenantId, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser('tenantId') tenantId: string, @Param('id') id: string) {
    return this.bh.remove(tenantId, id);
  }
}
