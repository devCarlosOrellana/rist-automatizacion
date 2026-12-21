import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { AiConfigService } from './ai-config.service';
import { AiConfigController } from './ai-config.controller';

@Module({
  imports: [PrismaModule],
  providers: [AiConfigService],
  controllers: [AiConfigController],
  exports: [AiConfigService],
})
export class AiConfigModule {}
