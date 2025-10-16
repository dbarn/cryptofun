import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { RecommendationQueryDto } from './dto/recommendation-query.dto';
import { RecommendationResponseDto } from './dto/recommendation-response.dto';

@Injectable()
export class RecommendationsService {
  constructor(private readonly prisma: PrismaService) {}

  async getRecommendations(
    query: RecommendationQueryDto,
  ): Promise<RecommendationResponseDto[]> {
    const { assetId, userId } = query;

    const recommendations = await this.prisma.recommendation.findMany({
      where: {
        ...(assetId ? { assetId } : {}),
        ...(userId ? { userId } : {}),
      },
      include: {
        asset: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return recommendations.map(({ asset, ...recommendation }) => ({
      ...recommendation,
      asset: {
        id: asset.id,
        symbol: asset.symbol,
        name: asset.name,
      },
    }));
  }
}
