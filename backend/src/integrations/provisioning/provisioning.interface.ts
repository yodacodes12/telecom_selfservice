import type { Integration } from '../types';

export type ProvisioningActionType =
  | 'ACTIVATE_PLAN'
  | 'CHANGE_PLAN'
  | 'ADD_ADDON'
  | 'REMOVE_ADDON'
  | 'SUSPEND'
  | 'RESUME'
  | 'SIM_SWAP';

export interface ProvisioningCommand {
  msisdn: string;
  action: ProvisioningActionType;
  /** Plan / add-on code or other action-specific parameters. */
  params?: Record<string, unknown>;
  correlationId: string;
}

export interface ProvisioningResult {
  externalRef: string;
  status: 'QUEUED' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  error?: string;
}

/** Network provisioning (HLR/HSS/PCRF stand-in). */
export interface ProvisioningService extends Integration {
  submit(command: ProvisioningCommand): Promise<ProvisioningResult>;
  getStatus(externalRef: string): Promise<ProvisioningResult>;
}
