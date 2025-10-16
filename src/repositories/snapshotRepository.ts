import { randomUUID } from 'crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '../db/client';

export interface SnapshotInput {
  assetId: string;
  timestamp: Date;
  open: number | string;
  high: number | string;
  low: number | string;
  close: number | string;
  volume: number | string;
}

const decimal = (value: number | string) => new Prisma.Decimal(value);

export async function createSnapshots(snapshots: SnapshotInput[]) {
  if (!snapshots.length) {
    return { count: 0 };
  }

  const rows = snapshots.map((snapshot) => ({
    id: randomUUID(),
    assetId: snapshot.assetId,
    timestamp: snapshot.timestamp,
    open: decimal(snapshot.open),
    high: decimal(snapshot.high),
    low: decimal(snapshot.low),
    close: decimal(snapshot.close),
    volume: decimal(snapshot.volume)
  }));

  return prisma.oHLCVSnapshot.createMany({
    data: rows,
    skipDuplicates: true
  });
}

export async function getSnapshots(params: {
  assetId: string;
  start?: Date;
  end?: Date;
}) {
  return prisma.oHLCVSnapshot.findMany({
    where: {
      assetId: params.assetId,
      timestamp: {
        gte: params.start,
        lte: params.end
      }
    },
    orderBy: { timestamp: 'asc' }
  });
}

export async function getLatestSnapshot(assetId: string) {
  return prisma.oHLCVSnapshot.findFirst({
    where: { assetId },
    orderBy: { timestamp: 'desc' }
  });
}
