export interface AssetMetadata {
  id: string;
  symbol: string;
  name: string;
}

export interface OHLCVSnapshotDTO {
  timestamp: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface HistoricalOHLCVParams {
  assetId: string;
  from: Date;
  to: Date;
}

export interface CryptoDataProvider {
  fetchAssetMetadata(assetId: string): Promise<AssetMetadata>;
  fetchHistoricalOHLCV(params: HistoricalOHLCVParams): Promise<OHLCVSnapshotDTO[]>;
}
