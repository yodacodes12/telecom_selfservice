import { scaffoldRouter } from '../../utils/scaffoldRouter';

export const paymentsRouter = scaffoldRouter({
  module: 'payments',
  description: 'Recharge and bill payments via the payment gateway',
  endpoints: [
    {
      method: 'post',
      path: '/recharge',
      summary: 'Initiate a prepaid recharge',
      roles: ['CUSTOMER'],
      phase: 3,
    },
    {
      method: 'post',
      path: '/bill',
      summary: 'Pay a postpaid bill',
      roles: ['CUSTOMER'],
      phase: 3,
    },
    {
      method: 'get',
      path: '/:id',
      summary: 'Payment status',
      roles: ['CUSTOMER', 'AGENT', 'SUPERVISOR'],
      phase: 3,
    },
  ],
});
