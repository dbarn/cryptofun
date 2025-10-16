import axios, { AxiosInstance } from 'axios';
import { differenceInCalendarDays } from 'date-fns';
import { ProviderConfig } from '../config';
import { RateLimiter } from './rateLimiter';
import { AssetMetadata, CryptoDataProvider, HistoricalOHLCVParams, OHLCVSnapshotDTO } from './types';

interface CoinGeckoAssetResponse {
  id: string;
  symbol: string;
  name: string;
}

interface CoinGeckoOHLCResponse extends Array<[number, number, number, number, number]> {}

interface CoinGeckoMarketChartRangeResponse {
  total_volumes: Array<[number, number]>;
}

export class CoinGeckoProvider implements CryptoDataProvider {
  private readonly client: AxiosInstance;
  private readonly limiter: RateLimiter;
  private readonly quoteCurrency: string;

  constructor(options: ProviderConfig, client?: AxiosInstance) {
    this.quoteCurrency = options.quoteCurrency;
    this.client = client ??
      axios.create({
        baseURL: options.baseUrl,
        timeout: 15000
      });
    this.limiter = new RateLimiter(options.rateLimit.maxRequests, options.rateLimit.perSeconds);
  }

  private schedule<T>(factory: () => Promise<T>): Promise<T> {
    return this.limiter.schedule(factory);
  }

  async fetchAssetMetadata(assetId: string): Promise<AssetMetadata> {
    const response = await this.schedule(() => this.client.get<CoinGeckoAssetResponse>(`/coins/${assetId}`));
    const { id, symbol, name } = response.data;
    return { id, symbol, name };
  }

  async fetchHistoricalOHLCV(params: HistoricalOHLCVParams): Promise<OHLCVSnapshotDTO[]> {
    const durationDays = Math.max(1, differenceInCalendarDays(params.to, params.from) || 1);

    const ohlcPromise = this.schedule(() =>
      this.client.get<CoinGeckoOHLCResponse>(`/coins/${params.assetId}/ohlc`, {
        params: {
          vs_currency: this.quoteCurrency,
          days: durationDays
        }
      })
    );

    const volumePromise = this.schedule(() =>
      this.client.get<CoinGeckoMarketChartRangeResponse>(`/coins/${params.assetId}/market_chart/range`, {
        params: {
          vs_currency: this.quoteCurrency,
          from: Math.floor(params.from.getTime() / 1000),
          to: Math.floor(params.to.getTime() / 1000)
        }
      })
    );

    const [ohlcResponse, volumeResponse] = await Promise.all([ohlcPromise, volumePromise]);

    const volumeMap = new Map<number, number>(volumeResponse.data.total_volumes);

    return ohlcResponse.data
      .map(([timestampMs, open, high, low, close]) => ({
        timestamp: new Date(timestampMs),
        open,
        high,
        low,
        close,
        volume: volumeMap.get(timestampMs) ?? 0
      }))
      .filter((entry) => entry.timestamp >= params.from && entry.timestamp <= params.to);
  }
}
