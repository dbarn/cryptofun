import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { AssetResponseDto } from './dto/asset-response.dto';

@Injectable()
export class AssetsService {
  constructor(private readonly prisma: PrismaService) {}

  async getAssets(): Promise<AssetResponseDto[]> {
    const assets = await this.prisma.asset.findMany({
      include: {
        priceSnapshots: {
          orderBy: { recordedAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { symbol: 'asc' },
    });

    return assets.map(({ priceSnapshots, ...asset }) => {
      const latestSnapshot = priceSnapshots[0];
      return {
        ...asset,
        latestPrice: latestSnapshot
          ? {
              value: this.toNumber(latestSnapshot.price),
              recordedAt: latestSnapshot.recordedAt,
            }
          : null,
      };
    });
  }

  private toNumber(value: Prisma.Decimal | number): number {
    return typeof value === 'number' ? value : value.toNumber();
  }
}
