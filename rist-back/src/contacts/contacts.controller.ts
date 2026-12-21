import {
  Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiQuery } from '@nestjs/swagger';
import { ContactsService } from './contacts.service';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Contacts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('contacts')
export class ContactsController {
  constructor(private contacts: ContactsService) {}

  @Get()
  @ApiQuery({ name: 'status', required: false })
  findAll(
    @CurrentUser('tenantId') tenantId: string,
    @Query('status') status?: string,
  ) {
    return this.contacts.findAll(tenantId, status);
  }

  @Get('stats')
  stats(@CurrentUser('tenantId') tenantId: string) {
    return this.contacts.stats(tenantId);
  }

  @Get('levanta')
  findForLevanta(@CurrentUser('tenantId') tenantId: string) {
    return this.contacts.findForLevanta(tenantId);
  }

  @Get(':id')
  findOne(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
  ) {
    return this.contacts.findOne(tenantId, id);
  }

  @Post()
  create(
    @CurrentUser('tenantId') tenantId: string,
    @Body() dto: CreateContactDto,
  ) {
    return this.contacts.create(tenantId, dto);
  }

  @Post('upsert')
  upsert(
    @CurrentUser('tenantId') tenantId: string,
    @Body() dto: CreateContactDto,
  ) {
    return this.contacts.upsertByName(tenantId, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateContactDto,
  ) {
    return this.contacts.update(tenantId, id, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
  ) {
    return this.contacts.remove(tenantId, id);
  }
}
