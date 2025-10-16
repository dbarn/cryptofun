import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { FeedbackService } from './feedback.service';

@Module({
  imports: [DatabaseModule],
  providers: [FeedbackService],
  exports: [FeedbackService],
})
export class FeedbackModule {}
