import {
  Controller, Post, Body, UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AssistantService } from './assistant.service';
import { ProcessMessageDto } from './dto/process-message.dto';

/**
 * Endpoint REST para procesar mensajes de WhatsApp con IA.
 * Lo usa la extensión Tampermonkey como alternativa HTTP al WebSocket.
 */
@ApiTags('Assistant')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('assistant')
export class AssistantController {
  constructor(private assistant: AssistantService) {}

  @Post('process')
  process(
    @CurrentUser('tenantId') tenantId: string,
    @Body() dto: ProcessMessageDto,
  ) {
    console.log('📩 [AssistantController] POST /api/assistant/process');
    console.log('   tenantId:', tenantId);
    console.log('   dto:', JSON.stringify(dto));
    return this.assistant.processMessage(tenantId, dto);
  }
}
