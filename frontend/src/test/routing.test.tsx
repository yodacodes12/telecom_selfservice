import { api } from '../services/api';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authService } from '../services/authService';
import { portalService } from '../services/portalService';
import { SAMPLE_SUMMARIES } from '../components/customer/sampleData';
import { makeUser, renderApp } from './renderApp';

vi.mock('../services/authService', () => ({ authService: { login: vi.fn(), me: vi.fn() } }));
vi.mock('../services/portalService', () => ({
  portalService: {
    health: vi.fn(),
    myProfile: vi.fn(),
    planCatalog: vi.fn(),
    usageSummary: vi.fn(),
  },
}));

const mocked = { auth: vi.mocked(authService), portal: vi.mocked(portalService) };

beforeEach(() => {
  vi.clearAllMocks();
  mocked.portal.health.mockResolvedValue({
    status: 'ok',
    service: 'api',
    version: '0.1.0',
    uptimeSeconds: 1,
    timestamp: '',
    database: { status: 'connected', latencyMs: 2 },
    integrations: [],
  });
  mocked.portal.myProfile.mockResolvedValue({
    id: 'c-1',
    customerNumber: 'CUST-100001',
    firstName: 'Test',
    lastName: 'Customer',
    email: 'c@example.com',
    phone: '+910000000000',
    city: 'Pune',
    state: 'MH',
    kycVerified: true,
    status: 'ACTIVE',
    accounts: [
      {
        id: 'a',
        accountNumber: 'ACC-1',
        type: 'PREPAID',
        connections: [
          {
            id: 'k',
            msisdn: '+919000000001',
            type: 'PREPAID',
            status: 'ACTIVE',
            nickname: 'Personal',
          },
        ],
      },
    ],
  });
  mocked.portal.planCatalog.mockResolvedValue([]);
  mocked.portal.usageSummary.mockResolvedValue(SAMPLE_SUMMARIES['sample-line-1']);
});

const sidebar = () => screen.getByRole('complementary');

describe('Protected routing', () => {
  it('redirects unauthenticated users to the login page', async () => {
    renderApp('/customer/usage');
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('sends a signed-in customer from / to the customer dashboard with customer navigation', async () => {
    mocked.auth.me.mockResolvedValue(makeUser('CUSTOMER'));
    renderApp('/', { signedIn: true });
    expect(await screen.findByRole('heading', { name: 'Hello, Test' })).toBeInTheDocument();
    const nav = within(sidebar());
    for (const label of [
      'Dashboard',
      'My Connections',
      'Usage',
      'Plans',
      'Recharge & Bills',
      'Add-ons',
      'Support',
    ]) {
      expect(nav.getByRole('link', { name: label })).toBeInTheDocument();
    }
    expect(nav.queryByRole('link', { name: 'Customer Search' })).not.toBeInTheDocument();
    expect(await screen.findByText('+919000000001')).toBeInTheDocument();
  });

  it('blocks a customer from the product admin console', async () => {
    mocked.auth.me.mockResolvedValue(makeUser('CUSTOMER'));
    renderApp('/admin/plans', { signedIn: true });
    expect(await screen.findByRole('heading', { name: 'Access restricted' })).toBeInTheDocument();
  });

  it('blocks an agent from the customer portal', async () => {
    mocked.auth.me.mockResolvedValue(makeUser('AGENT'));
    renderApp('/customer', { signedIn: true });
    expect(await screen.findByRole('heading', { name: 'Access restricted' })).toBeInTheDocument();
  });

  it.each(['AGENT', 'SUPERVISOR'] as const)(
    'gives %s the agent console navigation',
    async (role) => {
      mocked.auth.me.mockResolvedValue(makeUser(role));
      renderApp('/', { signedIn: true });
      expect(await screen.findByRole('heading', { name: 'Agent Dashboard' })).toBeInTheDocument();
      const nav = within(sidebar());
      for (const label of [
        'Agent Dashboard',
        'Customer Search',
        'Customer Details',
        'Service Requests',
        'Complaints',
        'Goodwill Credits',
      ]) {
        expect(nav.getByRole('link', { name: label })).toBeInTheDocument();
      }
    },
  );

  it('gives a product admin the admin console navigation and blocks the agent console', async () => {
    mocked.auth.me.mockResolvedValue(makeUser('PRODUCT_ADMIN'));
    const { unmount } = renderApp('/', { signedIn: true });
    expect(
      await screen.findByRole('heading', { name: 'Admin Dashboard' }, { timeout: 5000 }),
    ).toBeInTheDocument();
    const nav = within(sidebar());
    for (const label of [
      'Dashboard',
      'Plans',
      'Add-ons',
      'Rules',
      'Simulator',
      'Users',
      'Settings',
      'Audit log',
    ]) {
      expect(nav.getByRole('link', { name: label })).toBeInTheDocument();
    }
    unmount();
    renderApp('/agent', { signedIn: true });
    expect(await screen.findByRole('heading', { name: 'Access restricted' })).toBeInTheDocument();
  });

  it('drops an invalid stored session and shows login', async () => {
    mocked.auth.me.mockRejectedValue(new Error('401'));
    renderApp('/agent', { signedIn: true });
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('shows a not-found page for unknown routes', async () => {
    renderApp('/nowhere');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});

describe('Login page', () => {
  it('authenticates with the latest mobile challenge and redirects to the customer portal', async () => {
    const user = userEvent.setup();
    const post = vi
      .spyOn(api, 'post')
      .mockResolvedValueOnce({
        data: {
          data: {
            challengeId: 'challenge',
            maskedPhone: '••••0001',
            expiresAt: new Date(Date.now() + 300000).toISOString(),
          },
        },
      })
      .mockResolvedValueOnce({
        data: { data: { token: 'test-session', user: makeUser('CUSTOMER') } },
      });
    try {
      renderApp('/login');
      await user.click(await screen.findByRole('button', { name: 'Mobile OTP' }));
      await user.type(screen.getByLabelText('Mobile number'), '9000000001');
      await user.click(screen.getByRole('button', { name: 'Send code' }));
      await user.type(await screen.findByLabelText('Verification code'), '123456');
      await user.click(screen.getByRole('button', { name: 'Sign in' }));
      expect(post).toHaveBeenCalledWith(
        '/auth/otp/verify',
        expect.objectContaining({ challengeId: 'challenge', code: '123456' }),
      );
      expect(await screen.findByText('Hello, Test')).toBeInTheDocument();
    } finally {
      post.mockRestore();
    }
  });
  it('logs in and lands on the role home page', async () => {
    mocked.auth.login.mockResolvedValue({
      token: 't',
      tokenType: 'Bearer',
      expiresIn: '1h',
      user: makeUser('PRODUCT_ADMIN'),
    });
    renderApp('/login');
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Email'), 'productadmin@example.com');
    await user.type(screen.getByLabelText('Password'), 'secret-pass');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('heading', { name: 'Admin Dashboard' })).toBeInTheDocument();
    expect(mocked.auth.login).toHaveBeenCalledWith('productadmin@example.com', 'secret-pass');
  });

  it('returns the user to the page they originally requested', async () => {
    mocked.auth.login.mockResolvedValue({
      token: 't',
      tokenType: 'Bearer',
      expiresIn: '1h',
      user: makeUser('CUSTOMER'),
    });
    renderApp('/customer/usage');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Email'), 'customer1@example.com');
    await user.type(screen.getByLabelText('Password'), 'secret-pass');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('heading', { name: 'Usage' })).toBeInTheDocument();
  });

  it('shows an error message when login fails', async () => {
    mocked.auth.login.mockRejectedValue(new Error('Invalid email or password'));
    renderApp('/login');
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Email'), 'x@example.com');
    await user.type(screen.getByLabelText('Password'), 'bad');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('validates that both fields are filled', async () => {
    renderApp('/login');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Enter your email and password.'),
    );
    expect(mocked.auth.login).not.toHaveBeenCalled();
  });
});
