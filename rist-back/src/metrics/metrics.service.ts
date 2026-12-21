import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMetricDto } from './dto/create-metric.dto';

@Injectable()
export class MetricsService {
  constructor(private prisma: PrismaService) {}

  async record(tenantId: string, dto: CreateMetricDto) {
    return this.prisma.metricEvent.create({
      data: { ...dto, tenantId },
    });
  }

  async findAll(tenantId: string, type?: string, from?: string, to?: string) {
    return this.prisma.metricEvent.findMany({
      where: {
        tenantId,
        ...(type ? { type } : {}),
        ...(from || to
          ? {
              createdAt: {
                ...(from ? { gte: new Date(from) } : {}),
                ...(to ? { lte: new Date(to) } : {}),
              },
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 500,
    });
  }

  /** Resumen del día */
  async dailySummary(tenantId: string, date?: string) {
    const day = date ? new Date(date) : new Date();
    const start = new Date(day);
    start.setHours(0, 0, 0, 0);
    const end = new Date(day);
    end.setHours(23, 59, 59, 999);

    const events = await this.prisma.metricEvent.groupBy({
      by: ['type'],
      where: { tenantId, createdAt: { gte: start, lte: end } },
      _count: true,
    });

    const result: Record<string, number> = {};
    events.forEach((e) => {
      result[e.type] = e._count;
    });
    return { date: start.toISOString().split('T')[0], metrics: result };
  }
}
