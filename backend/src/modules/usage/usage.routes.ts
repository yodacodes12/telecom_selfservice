import { scaffoldRouter } from '../../utils/scaffoldRouter';

const ALL_CARE = ['CUSTOMER', 'AGENT', 'SUPERVISOR'] as const;

export const usageRouter = scaffoldRouter({
  module: 'usage',
  description: 'Usage balances, history and usage caps',
  endpoints: [
    {
      method: 'get',
      path: '/connections/:connectionId/summary',
      summary: 'Current bucket balances',
      roles: [...ALL_CARE],
      phase: 2,
    },
    {
      method: 'get',
      path: '/connections/:connectionId/history',
      summary: 'Usage history',
      roles: [...ALL_CARE],
      phase: 2,
    },
    {
      method: 'get',
      path: '/connections/:connectionId/caps',
      summary: 'Configured usage caps',
      roles: [...ALL_CARE],
      phase: 3,
    },
    {
      method: 'put',
      path: '/connections/:connectionId/caps',
      summary: 'Set usage caps and alert thresholds',
      roles: ['CUSTOMER'],
      phase: 3,
    },
  ],
});
