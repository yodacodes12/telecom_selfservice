import type { Integration } from '../types';

export interface SmsMessage {
  to: string;
  body: string;
  /** e.g. OTP, USAGE_ALERT, PAYMENT_RECEIPT — used for template routing later. */
  category: string;
}

export interface SmsResult {
  messageId: string;
  status: 'QUEUED' | 'SENT' | 'FAILED';
}

/** SMS gateway used for OTPs and notifications. */
export interface SmsGateway extends Integration {
  send(message: SmsMessage): Promise<SmsResult>;
}
