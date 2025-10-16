import { RecommendationType } from '@prisma/client';

export interface RecommendationResponseDto {
  id: string;
  assetId: string;
  userId: string | null;
  recommendationType: RecommendationType;
  confidence: number | null;
  rationale: string | null;
  createdAt: Date;
  updatedAt: Date;
  asset: {
    id: string;
    symbol: string;
    name: string;
  };
}
