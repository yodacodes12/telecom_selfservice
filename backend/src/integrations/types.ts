/** Common contract every external-system adapter implements. */
export interface IntegrationHealth {
  name: string;
  mode: 'mock' | 'live';
  healthy: boolean;
}

export interface Integration {
  readonly name: string;
  healthCheck(): Promise<IntegrationHealth>;
}

/** Thrown by adapters for operations that are defined but not yet implemented. */
export class IntegrationNotImplementedError extends Error {
  constructor(integration: string, operation: string) {
    super(`${integration}.${operation} is not implemented yet (planned for a later phase)`);
    this.name = 'IntegrationNotImplementedError';
  }
}

export abstract class MockIntegration implements Integration {
  abstract readonly name: string;

  async healthCheck(): Promise<IntegrationHealth> {
    return { name: this.name, mode: 'mock', healthy: true };
  }

  protected notImplemented(operation: string): never {
    throw new IntegrationNotImplementedError(this.name, operation);
  }
}
