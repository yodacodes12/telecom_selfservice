import { config } from '../config/env';
import type { BillingService } from './billing';
import { MockBillingAdapter } from './billing/mockBilling.adapter';
import type { PaymentGateway } from './payment';
import { MockPaymentAdapter } from './payment/mockPayment.adapter';
import type { ProvisioningService } from './provisioning';
import { MockProvisioningAdapter } from './provisioning/mockProvisioning.adapter';
import type { SmsGateway } from './sms';
import { MockSmsAdapter } from './sms/mockSms.adapter';
import type { IntegrationHealth } from './types';
import type { UsageMediationService } from './usage';
import { MockUsageAdapter } from './usage/mockUsage.adapter';

export interface Integrations {
  billing: BillingService;
  payment: PaymentGateway;
  provisioning: ProvisioningService;
  usage: UsageMediationService;
  sms: SmsGateway;
}

/**
 * Integration registry. Services depend on the interfaces above, never on a
 * concrete adapter, so a live implementation can be swapped in via
 * INTEGRATION_MODE without touching business code.
 */
function createIntegrations(mode: typeof config.integrationMode): Integrations {
  switch (mode) {
    case 'mock':
      return {
        billing: new MockBillingAdapter(),
        payment: new MockPaymentAdapter(),
        provisioning: new MockProvisioningAdapter(),
        usage: new MockUsageAdapter(),
        sms: new MockSmsAdapter(),
      };
  }
}

export const integrations: Integrations = createIntegrations(config.integrationMode);

export async function integrationsHealth(): Promise<IntegrationHealth[]> {
  return Promise.all(Object.values(integrations).map((i) => i.healthCheck()));
}

export * from './types';
