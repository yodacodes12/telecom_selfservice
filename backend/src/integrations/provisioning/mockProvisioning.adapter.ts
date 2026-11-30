import { MockIntegration } from '../types';
import type {
  ProvisioningCommand,
  ProvisioningResult,
  ProvisioningService,
} from './provisioning.interface';

export class MockProvisioningAdapter extends MockIntegration implements ProvisioningService {
  readonly name = 'provisioning';

  async submit(_command: ProvisioningCommand): Promise<ProvisioningResult> {
    return this.notImplemented('submit');
  }
  async getStatus(_externalRef: string): Promise<ProvisioningResult> {
    return this.notImplemented('getStatus');
  }
}
