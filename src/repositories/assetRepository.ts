import { Prisma } from '@prisma/client';
import { prisma } from '../db/client';

export interface AssetUpsertInput {
  id: string;
  symbol: string;
  name: string;
  providerId: string;
  metadata?: Record<string, unknown>;
}

export async function upsertAsset(data: AssetUpsertInput) {
  return prisma.asset.upsert({
    where: { id: data.id },
    create: {
      id: data.id,
      symbol: data.symbol,
      name: data.name,
      providerId: data.providerId,
      metadata: data.metadata as Prisma.JsonObject | undefined
    },
    update: {
      symbol: data.symbol,
      name: data.name,
      providerId: data.providerId,
      metadata: data.metadata as Prisma.JsonObject | undefined
    }
  });
}

export async function findAssetById(id: string) {
  return prisma.asset.findUnique({ where: { id } });
}

export async function findAssetsByIds(ids: string[]) {
  return prisma.asset.findMany({ where: { id: { in: ids } } });
}

export async function listAssets() {
  return prisma.asset.findMany();
}

export async function upsertProviderSyncState(params: {
  assetId: string;
  provider: string;
  lastSyncedAt?: Date | null;
  metadata?: Record<string, unknown>;
}) {
  return prisma.providerSyncState.upsert({
    where: {
      assetId_provider: {
        assetId: params.assetId,
        provider: params.provider
      }
    },
    create: {
      assetId: params.assetId,
      provider: params.provider,
      lastSyncedAt: params.lastSyncedAt ?? null,
      metadata: params.metadata as Prisma.JsonObject | undefined
    },
    update: {
      lastSyncedAt: params.lastSyncedAt ?? null,
      metadata: params.metadata as Prisma.JsonObject | undefined
    }
  });
}

export async function getProviderSyncState(assetId: string, provider: string) {
  return prisma.providerSyncState.findUnique({
    where: {
      assetId_provider: {
        assetId,
        provider
      }
    }
  });
}
