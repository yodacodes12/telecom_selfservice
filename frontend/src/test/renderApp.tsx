import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../App';
import { AppRoutes } from '../routes/AppRoutes';
import { tokenStorage } from '../services/tokenStorage';
import type { Role, SessionUser } from '../types/auth';

export function makeUser(role: Role): SessionUser {
  return {
    id: `u-${role}`,
    email: `${role.toLowerCase()}@example.com`,
    fullName: `Test ${role.charAt(0)}${role.slice(1).toLowerCase()}`,
    role,
    permissions: [],
    customerId: role === 'CUSTOMER' ? 'c-1' : null,
  };
}

/** Renders the full route tree at `path`, optionally with a stored session token. */
export function renderApp(path: string, { signedIn = false } = {}) {
  if (signedIn) tokenStorage.set('test-token');
  else tokenStorage.clear();
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppProviders>
        <AppRoutes />
      </AppProviders>
    </MemoryRouter>,
  );
}
