import { Module } from '@nestjs/common';
import { AiConfigModule } from '../ai-config/ai-config.module';
import { PrismaModule } from '../prisma/prisma.module';
import { AssistantController } from './assistant.controller';
import { AssistantGateway } from './assistant.gateway';
import { AssistantService } from './assistant.service';

@Module({
  imports: [PrismaModule, AiConfigModule],
  controllers: [AssistantController],
  providers: [AssistantService, AssistantGateway],
  exports: [AssistantService],
})
export class AssistantModule {}