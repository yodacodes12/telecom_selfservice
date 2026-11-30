import { scaffoldRouter } from '../../utils/scaffoldRouter';

const ALL_CARE = ['CUSTOMER', 'AGENT', 'SUPERVISOR'] as const;

export const connectionsRouter = scaffoldRouter({
  module: 'connections',
  description: 'Mobile connections (MSISDNs) owned by a customer account',
  endpoints: [
    { method: 'get', path: '/mine', summary: 'List my connections', roles: ['CUSTOMER'], phase: 2 },
    {
      method: 'get',
      path: '/:id',
      summary: 'Connection details and current subscriptions',
      roles: [...ALL_CARE],
      phase: 2,
    },
    {
      method: 'post',
      path: '/:id/suspend',
      summary: 'Temporarily suspend a connection',
      roles: ['AGENT', 'SUPERVISOR'],
      phase: 4,
    },
    {
      method: 'post',
      path: '/:id/resume',
      summary: 'Resume a suspended connection',
      roles: ['AGENT', 'SUPERVISOR'],
      phase: 4,
    },
  ],
});
