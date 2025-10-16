import { IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

export class SubmitFeedbackDto {
  @IsUUID()
  recommendationId!: string;

  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @IsOptional()
  @IsString()
  comment?: string;
}
