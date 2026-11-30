import { scaffoldRouter } from '../../utils/scaffoldRouter';

const ADMIN = ['PRODUCT_ADMIN'] as const;

export const adminRouter = scaffoldRouter({
  module: 'admin',
  description: 'Product administration: plans, add-ons, eligibility and launches',
  endpoints: [
    {
      method: 'get',
      path: '/plans',
      summary: 'All plans incl. drafts',
      roles: [...ADMIN],
      phase: 5,
    },
    { method: 'post', path: '/plans', summary: 'Create plan', roles: [...ADMIN], phase: 5 },
    { method: 'put', path: '/plans/:id', summary: 'Update plan', roles: [...ADMIN], phase: 5 },
    { method: 'post', path: '/addons', summary: 'Create add-on', roles: [...ADMIN], phase: 5 },
    {
      method: 'put',
      path: '/eligibility-rules/:planId',
      summary: 'Set eligibility rules',
      roles: [...ADMIN],
      phase: 5,
    },
    {
      method: 'post',
      path: '/launches',
      summary: 'Schedule a launch',
      roles: [...ADMIN],
      phase: 5,
    },
    {
      method: 'get',
      path: '/audit-logs',
      summary: 'Audit trail',
      roles: ['PRODUCT_ADMIN', 'SUPERVISOR'],
      phase: 5,
    },
  ],
});
