import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { TenantsModule } from './tenants/tenants.module';
import { ContactsModule } from './contacts/contacts.module';
import { ProductsModule } from './products/products.module';
import { TemplatesModule } from './templates/templates.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { MetricsModule } from './metrics/metrics.module';
import { SessionsModule } from './sessions/sessions.module';
import { PackagesModule } from './packages/packages.module';
import { RulesModule } from './rules/rules.module';
import { PromotionsModule } from './promotions/promotions.module';
import { BusinessHoursModule } from './business-hours/business-hours.module';
import { AiConfigModule } from './ai-config/ai-config.module';
import { UploadsModule } from './uploads/uploads.module';
import { AssistantModule } from './assistant/assistant.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    TenantsModule,
    ContactsModule,
    ProductsModule,
    TemplatesModule,
    AppointmentsModule,
    MetricsModule,
    SessionsModule,
    PackagesModule,
    RulesModule,
    PromotionsModule,
    BusinessHoursModule,
    AiConfigModule,
    UploadsModule,
    AssistantModule
  ],
})
export class AppModule { }
