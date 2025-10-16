import { IsOptional, IsUUID } from 'class-validator';

export class RecommendationQueryDto {
  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsOptional()
  @IsUUID()
  assetId?: string;
}
