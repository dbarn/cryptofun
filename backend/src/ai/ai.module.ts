import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { AiService } from './ai.service';

@Module({
  imports: [DatabaseModule],
  providers: [AiService],
  exports: [AiService],
})
export class AiModule {}
