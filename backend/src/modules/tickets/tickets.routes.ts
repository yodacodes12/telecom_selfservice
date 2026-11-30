import { scaffoldRouter } from '../../utils/scaffoldRouter';

const STAFF = ['AGENT', 'SUPERVISOR'] as const;

export const ticketsRouter = scaffoldRouter({
  module: 'tickets',
  description: 'Complaints and service requests',
  endpoints: [
    {
      method: 'get',
      path: '/mine',
      summary: 'My complaints and requests',
      roles: ['CUSTOMER'],
      phase: 4,
    },
    {
      method: 'post',
      path: '/',
      summary: 'Raise a complaint',
      roles: ['CUSTOMER', ...STAFF],
      phase: 4,
    },
    { method: 'get', path: '/queue', summary: 'Agent work queue', roles: [...STAFF], phase: 4 },
    {
      method: 'patch',
      path: '/:id',
      summary: 'Update status / assignment',
      roles: [...STAFF],
      phase: 4,
    },
    {
      method: 'get',
      path: '/service-requests',
      summary: 'Service request list',
      roles: [...STAFF],
      phase: 4,
    },
  ],
});
