import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';

describe('Application (e2e)', () => {
  let app: INestApplication;
  let prisma: {
    asset: { findMany: jest.Mock };
    recommendation: { findMany: jest.Mock };
    $queryRaw: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      asset: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'asset-1',
            symbol: 'AST1',
            name: 'Asset One',
            description: 'An excellent asset',
            createdAt: new Date('2024-01-01T00:00:00.000Z'),
            updatedAt: new Date('2024-01-02T00:00:00.000Z'),
            priceSnapshots: [
              {
                id: 'snapshot-1',
                assetId: 'asset-1',
                price: 100.1,
                recordedAt: new Date('2024-01-03T00:00:00.000Z'),
              },
            ],
          },
        ]),
      },
      recommendation: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'rec-1',
            assetId: 'asset-1',
            userId: 'user-1',
            recommendationType: 'BUY',
            confidence: 0.85,
            rationale: 'Strong fundamentals',
            createdAt: new Date('2024-01-03T00:00:00.000Z'),
            updatedAt: new Date('2024-01-03T00:00:00.000Z'),
            asset: {
              id: 'asset-1',
              symbol: 'AST1',
              name: 'Asset One',
            },
          },
        ]),
      },
      $queryRaw: jest.fn().mockResolvedValue([{ ok: 1 }]),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    jest.clearAllMocks();
  });

  it('returns asset listings', async () => {
    const response = await request(app.getHttpServer()).get('/assets').expect(200);

    expect(prisma.asset.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: { symbol: 'asc' },
        include: expect.any(Object),
      }),
    );

    expect(response.body).toEqual([
      expect.objectContaining({
        id: 'asset-1',
        symbol: 'AST1',
        latestPrice: {
          value: 100.1,
          recordedAt: new Date('2024-01-03T00:00:00.000Z').toISOString(),
        },
      }),
    ]);
  });

  it('returns recommendations', async () => {
    const response = await request(app.getHttpServer())
      .get('/recommendations')
      .query({ userId: 'user-1' })
      .expect(200);

    expect(prisma.recommendation.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ userId: 'user-1' }),
      }),
    );

    expect(response.body).toEqual([
      expect.objectContaining({
        id: 'rec-1',
        recommendationType: 'BUY',
        asset: expect.objectContaining({ symbol: 'AST1' }),
      }),
    ]);
  });

  it('exposes health status', async () => {
    const response = await request(app.getHttpServer()).get('/health').expect(200);

    expect(response.body).toEqual(
      expect.objectContaining({
        status: 'ok',
        services: expect.objectContaining({ database: 'ok' }),
      }),
    );
  });
});
