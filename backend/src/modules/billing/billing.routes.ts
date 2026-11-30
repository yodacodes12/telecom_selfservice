import { scaffoldRouter } from '../../utils/scaffoldRouter';

const ALL_CARE = ['CUSTOMER', 'AGENT', 'SUPERVISOR'] as const;

export const billingRouter = scaffoldRouter({
  module: 'billing',
  description: 'Postpaid bills and prepaid recharge history',
  endpoints: [
    {
      method: 'get',
      path: '/accounts/:accountId/bills',
      summary: 'Bill history',
      roles: [...ALL_CARE],
      phase: 3,
    },
    {
      method: 'get',
      path: '/bills/:billId',
      summary: 'Bill details with line items',
      roles: [...ALL_CARE],
      phase: 3,
    },
    {
      method: 'get',
      path: '/connections/:connectionId/recharges',
      summary: 'Recharge history',
      roles: [...ALL_CARE],
      phase: 3,
    },
  ],
});
