export interface AssetResponseDto {
  id: string;
  symbol: string;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
  latestPrice: {
    value: number;
    recordedAt: Date;
  } | null;
}
