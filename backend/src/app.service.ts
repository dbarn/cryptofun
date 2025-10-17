import { Injectable } from '@nestjs/common';
import { createLogger } from '@project/shared';

@Injectable()
export class AppService {
  private readonly logger = createLogger('AppService');

  getStatus() {
    this.logger.info('Health check requested');
    return {
      status: 'ok'
    };
  }
}
