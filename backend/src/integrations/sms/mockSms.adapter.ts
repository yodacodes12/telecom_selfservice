import { MockIntegration } from '../types';
import type { SmsGateway, SmsMessage, SmsResult } from './sms.interface';

export class MockSmsAdapter extends MockIntegration implements SmsGateway {
  readonly name = 'sms';

  async send(_message: SmsMessage): Promise<SmsResult> {
    return this.notImplemented('send');
  }
}
