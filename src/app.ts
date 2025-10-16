import express, { Request, Response } from 'express';
import { z } from 'zod';
import { IngestionService } from './services/ingestionService';
import { listAssets, findAssetById } from './repositories/assetRepository';

export interface AppDependencies {
  ingestionService: IngestionService;
}

const HistoricalQuerySchema = z.object({
  start: z.string().optional(),
  end: z.string().optional()
});

export function createApp(deps: AppDependencies) {
  const app = express();

  app.use(express.json());

  app.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.get('/assets', async (_req, res) => {
    const assets = await listAssets();
    res.json({
      data: assets.map((asset) => ({
        id: asset.id,
        symbol: asset.symbol,
        name: asset.name,
        providerId: asset.providerId,
        metadata: asset.metadata
      }))
    });
  });

  app.get('/assets/:assetId/ohlcv', async (req, res) => {
    const parseResult = HistoricalQuerySchema.safeParse(req.query);
    if (!parseResult.success) {
      return res.status(400).json({ error: 'Invalid query parameters' });
    }

    const { start, end } = parseResult.data;
    const startDate = start ? new Date(start) : undefined;
    const endDate = end ? new Date(end) : undefined;

    if (startDate && Number.isNaN(startDate.getTime())) {
      return res.status(400).json({ error: 'Invalid start date' });
    }

    if (endDate && Number.isNaN(endDate.getTime())) {
      return res.status(400).json({ error: 'Invalid end date' });
    }

    if (startDate && endDate && startDate > endDate) {
      return res.status(400).json({ error: 'Start date must be before end date' });
    }

    const asset = await findAssetById(req.params.assetId);
    if (!asset) {
      return res.status(404).json({ error: 'Asset not found' });
    }

    const snapshots = await deps.ingestionService.getHistoricalSnapshots({
      assetId: req.params.assetId,
      start: startDate,
      end: endDate
    });

    const data = snapshots.map((snapshot) => ({
      id: snapshot.id,
      timestamp: snapshot.timestamp.toISOString(),
      open: snapshot.open.toNumber(),
      high: snapshot.high.toNumber(),
      low: snapshot.low.toNumber(),
      close: snapshot.close.toNumber(),
      volume: snapshot.volume.toNumber()
    }));

    res.json({ data });
  });

  return app;
}
