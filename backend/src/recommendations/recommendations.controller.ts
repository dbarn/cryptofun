import { Controller, Get, Query } from '@nestjs/common';
import { RecommendationQueryDto } from './dto/recommendation-query.dto';
import { RecommendationResponseDto } from './dto/recommendation-response.dto';
import { RecommendationsService } from './recommendations.service';

@Controller('recommendations')
export class RecommendationsController {
  constructor(private readonly recommendationsService: RecommendationsService) {}

  @Get()
  async listRecommendations(
    @Query() query: RecommendationQueryDto,
  ): Promise<RecommendationResponseDto[]> {
    return this.recommendationsService.getRecommendations(query);
  }
}
