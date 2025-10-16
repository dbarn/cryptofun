import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class AiService {
  constructor(private readonly prisma: PrismaService) {}

  async getModelPerformance(modelName: string) {
    return this.prisma.modelPerformanceMetric.findMany({
      where: { modelName },
      orderBy: { recordedAt: 'desc' },
      take: 10,
    });
  }
}
