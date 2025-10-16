import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { AssetsService } from './assets.service';
import { PrismaService } from '../database/prisma.service';

describe('AssetsService', () => {
  let service: AssetsService;
  let prisma: { asset: { findMany: jest.Mock } };

  beforeEach(async () => {
    prisma = {
      asset: {
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [AssetsService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get(AssetsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('maps assets with their latest price snapshot', async () => {
    const recordedAt = new Date('2024-01-01T00:00:00.000Z');
    prisma.asset.findMany.mockResolvedValue([
      {
        id: 'asset-1',
        symbol: 'AST1',
        name: 'Asset One',
        description: null,
        createdAt: new Date('2023-12-31T00:00:00.000Z'),
        updatedAt: new Date('2023-12-31T00:00:00.000Z'),
        priceSnapshots: [
          {
            id: 'snapshot-1',
            assetId: 'asset-1',
            price: new Prisma.Decimal('123.45'),
            recordedAt,
          },
        ],
      },
    ]);

    const result = await service.getAssets();

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual(
      expect.objectContaining({
        id: 'asset-1',
        latestPrice: {
          value: 123.45,
          recordedAt,
        },
      }),
    );
  });

  it('returns null latest price when snapshots are unavailable', async () => {
    prisma.asset.findMany.mockResolvedValue([
      {
        id: 'asset-2',
        symbol: 'AST2',
        name: 'Asset Two',
        description: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        priceSnapshots: [],
      },
    ]);

    const result = await service.getAssets();

    expect(result[0].latestPrice).toBeNull();
  });
});
