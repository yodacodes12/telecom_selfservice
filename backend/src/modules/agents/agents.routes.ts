import { scaffoldRouter } from '../../utils/scaffoldRouter';

const STAFF = ['AGENT', 'SUPERVISOR'] as const;

export const agentsRouter = scaffoldRouter({
  module: 'agents',
  description: 'Customer care agent console: dashboard and goodwill credits',
  endpoints: [
    {
      method: 'get',
      path: '/dashboard',
      summary: 'Agent KPIs and queue overview',
      roles: [...STAFF],
      phase: 4,
    },
    {
      method: 'post',
      path: '/goodwill-credits',
      summary: 'Request a goodwill credit',
      roles: [...STAFF],
      phase: 4,
    },
    {
      method: 'post',
      path: '/goodwill-credits/:id/approve',
      summary: 'Approve a goodwill credit',
      roles: ['SUPERVISOR'],
      phase: 4,
    },
  ],
});
