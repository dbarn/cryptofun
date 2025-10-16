import { Test, TestingModule } from '@nestjs/testing';
import { RecommendationsService } from './recommendations.service';
import { PrismaService } from '../database/prisma.service';

describe('RecommendationsService', () => {
  let service: RecommendationsService;
  let prisma: { recommendation: { findMany: jest.Mock } };

  beforeEach(async () => {
    prisma = {
      recommendation: {
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [RecommendationsService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get(RecommendationsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('returns recommendations with asset metadata', async () => {
    prisma.recommendation.findMany.mockResolvedValue([
      {
        id: 'rec-1',
        assetId: 'asset-1',
        userId: 'user-1',
        recommendationType: 'BUY',
        confidence: 0.9,
        rationale: 'Long-term growth expected',
        createdAt: new Date('2024-01-01T00:00:00.000Z'),
        updatedAt: new Date('2024-01-02T00:00:00.000Z'),
        asset: {
          id: 'asset-1',
          symbol: 'AST1',
          name: 'Asset One',
        },
      },
    ]);

    const result = await service.getRecommendations({});

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual(
      expect.objectContaining({
        id: 'rec-1',
        asset: expect.objectContaining({ symbol: 'AST1' }),
      }),
    );
  });

  it('applies query filters when provided', async () => {
    prisma.recommendation.findMany.mockResolvedValue([]);

    await service.getRecommendations({ userId: 'user-1', assetId: 'asset-2' });

    expect(prisma.recommendation.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId: 'user-1',
          assetId: 'asset-2',
        }),
      }),
    );
  });
});
