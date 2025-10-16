import { Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

export interface NotificationPayload {
  userId: string;
  message: string;
  channel: 'email' | 'sms' | 'push';
}

@Injectable()
export class NotificationsService {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext(NotificationsService.name);
  }

  async dispatch(payload: NotificationPayload): Promise<void> {
    this.logger.info({ payload }, 'Dispatching notification');
  }
}
