import { scaffoldRouter } from '../../utils/scaffoldRouter';

export const addonsRouter = scaffoldRouter({
  module: 'addons',
  description: 'Data, voice, roaming and OTT add-on packs',
  endpoints: [
    {
      method: 'get',
      path: '/catalog',
      summary: 'Available add-ons for a connection',
      roles: ['CUSTOMER', 'AGENT', 'SUPERVISOR'],
      phase: 3,
    },
    {
      method: 'post',
      path: '/:id/purchase',
      summary: 'Purchase an add-on',
      roles: ['CUSTOMER'],
      phase: 3,
    },
    {
      method: 'delete',
      path: '/subscriptions/:subscriptionId',
      summary: 'Cancel an add-on',
      roles: ['CUSTOMER', 'AGENT', 'SUPERVISOR'],
      phase: 3,
    },
  ],
});
