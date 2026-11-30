import { scaffoldRouter } from '../../utils/scaffoldRouter';

export const notificationsRouter = scaffoldRouter({
  module: 'notifications',
  description: 'In-app alerts and notification preferences',
  endpoints: [
    { method: 'get', path: '/mine', summary: 'My alerts', roles: ['CUSTOMER'], phase: 3 },
    {
      method: 'patch',
      path: '/:id/read',
      summary: 'Mark alert as read',
      roles: ['CUSTOMER'],
      phase: 3,
    },
  ],
});
