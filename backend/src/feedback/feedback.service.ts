import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { SubmitFeedbackDto } from './dto/submit-feedback.dto';

@Injectable()
export class FeedbackService {
  constructor(private readonly prisma: PrismaService) {}

  async submitFeedback(dto: SubmitFeedbackDto) {
    return this.prisma.userFeedback.create({
      data: {
        recommendationId: dto.recommendationId,
        userId: dto.userId,
        rating: dto.rating,
        comment: dto.comment,
      },
      include: {
        recommendation: true,
      },
    });
  }
}
