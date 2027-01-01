import { randomUUID } from 'node:crypto';
import { config } from '../../config/env';
import { MockIntegration } from '../types';
import type { SmsGateway, SmsMessage, SmsResult } from './sms.interface';

export class MockSmsAdapter extends MockIntegration implements SmsGateway {
  readonly name = 'sms';

  async send(message: SmsMessage): Promise<SmsResult> {
    if (config.isProduction) return this.notImplemented('send');
    if (
      config.env === 'development' &&
      process.env.SHOW_DEMO_OTP === 'true' &&
      message.category === 'OTP'
    ) {
      console.info('[OTP] Mobile ending ' + message.to.slice(-4) + ' | ' + message.body);
    }
    return { messageId: randomUUID(), status: 'SENT' };
  }
}
