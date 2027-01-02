import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SAMPLE_SUMMARIES } from '../components/customer/sampleData';
import { formatUnits } from '../components/customer/formatUnits';
import { UsageMeter } from '../components/customer/UsageMeter';
import { CustomerDashboardPage } from '../pages/customer/DashboardPage';
import { portalService } from '../services/portalService';
import { sampleMode } from '../services/sampleMode';
import type { CustomerProfile, UsageSummary } from '../types/api';

vi.mock('../services/portalService', () => ({
  portalService: { myProfile: vi.fn(), usageSummary: vi.fn() },
}));
const portal = vi.mocked(portalService);

const profile: CustomerProfile = {
  id: 'c-1',
  customerNumber: 'CUST-100001',
  firstName: 'Asha',
  lastName: 'Iyer',
  email: 'asha@example.com',
  phone: '+919000000001',
  city: 'Pune',
  state: 'MH',
  kycVerified: true,
  status: 'ACTIVE',
  accounts: [
    {
      id: 'acc-1',
      accountNumber: 'ACC-1',
      type: 'PREPAID',
      connections: [
        {
          id: 'line-1',
          msisdn: '+919000000001',
          type: 'PREPAID',
          status: 'ACTIVE',
          nickname: 'Me',
        },
        {
          id: 'line-2',
          msisdn: '+919000000002',
          type: 'PREPAID',
          status: 'ACTIVE',
          nickname: 'Dad',
        },
      ],
    },
  ],
};

function summary(id: string, overrides: Partial<UsageSummary> = {}): UsageSummary {
  return {
    connection: { id, msisdn: '+919000000001', nickname: 'Me', type: 'PREPAID', status: 'ACTIVE' },
    account: {
      id: 'acc-1',
      accountNumber: 'ACC-1',
      type: 'PREPAID',
      balance: 150,
      creditLimit: null,
      nextBillDate: null,
    },
    plan: {
      id: 'p',
      code: 'PRE-299',
      name: 'Smart 299',
      type: 'PREPAID',
      price: 299,
      validityDays: 28,
    },
    validity: {
      startsAt: '2027-01-01T00:00:00.000Z',
      endsAt: '2027-01-29T00:00:00.000Z',
      daysLeft: 18,
      autoRenew: false,
    },
    usage: [
      {
        type: 'DATA',
        unit: 'MB',
        used: 5120,
        total: 10240,
        remaining: 5120,
        percent: 50,
        unlimited: false,
        level: 'NORMAL',
      },
      {
        type: 'VOICE',
        unit: 'MIN',
        used: 45,
        total: null,
        remaining: null,
        percent: null,
        unlimited: true,
        level: 'NORMAL',
      },
      {
        type: 'SMS',
        unit: 'SMS',
        used: 10,
        total: 100,
        remaining: 90,
        percent: 10,
        unlimited: false,
        level: 'NORMAL',
      },
    ],
    alertThresholds: [80, 100],
    asOf: '2027-01-11T10:00:00.000Z',
    ...overrides,
  };
}

const renderPage = () =>
  render(
    <MemoryRouter>
      <CustomerDashboardPage />
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.clearAllMocks();
  portal.myProfile.mockResolvedValue(profile);
  portal.usageSummary.mockImplementation(async (id) => summary(id));
});
afterEach(() => sampleMode.set(false));

describe('formatUnits', () => {
  it('shows data in MB below 1 GB and in GB above it', () => {
    expect(formatUnits(850, 'MB')).toBe('850 MB');
    expect(formatUnits(1536, 'MB')).toBe('1.5 GB');
    expect(formatUnits(10240, 'MB')).toBe('10 GB');
    expect(formatUnits(153600, 'MB')).toBe('150 GB');
    expect(formatUnits(412, 'MIN')).toBe('412 min');
    expect(formatUnits(1200, 'SMS')).toBe('1,200 SMS');
  });
});

describe('UsageMeter', () => {
  it('renders a progress bar with the percent used', () => {
    render(<UsageMeter meter={summary('x').usage[0]} />);
    expect(screen.getByRole('progressbar', { name: 'Data used' })).toHaveAttribute(
      'aria-valuenow',
      '50',
    );
    expect(screen.getByText('5 GB of 10 GB used')).toBeInTheDocument();
  });

  it('shows unlimited allowances without a bar', () => {
    render(<UsageMeter meter={summary('x').usage[1]} />);
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.getByText('Unlimited · 45 min used')).toBeInTheDocument();
  });

  it('marks 80% as a warning and 100% as limit reached', () => {
    const base = summary('x').usage[0];
    const { rerender } = render(
      <UsageMeter
        meter={{ ...base, used: 8192, remaining: 2048, percent: 80, level: 'WARNING' }}
      />,
    );
    expect(screen.getByText('80% used')).toBeInTheDocument();
    rerender(
      <UsageMeter
        meter={{ ...base, used: 10240, remaining: 0, percent: 100, level: 'EXHAUSTED' }}
      />,
    );
    expect(screen.getByText('Limit reached')).toBeInTheDocument();
  });
});

describe('Customer dashboard', () => {
  it('shows balance, plan, validity and the three meters for the first line', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Hello, Asha' })).toBeInTheDocument();
    expect(await screen.findByText('₹150.00')).toBeInTheDocument();
    expect(screen.getByText('Smart 299')).toBeInTheDocument();
    expect(screen.getByText('18 days left')).toBeInTheDocument();
    const usage = screen.getByRole('region', { name: 'Usage summary' });
    for (const label of ['Data', 'Calls', 'SMS'])
      expect(within(usage).getByRole('heading', { name: label })).toBeInTheDocument();
    expect(portal.usageSummary).toHaveBeenCalledWith('line-1');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('loads the other number when the customer picks it', async () => {
    const user = userEvent.setup();
    renderPage();
    const picker = await screen.findByRole('group', { name: 'Choose a number' });
    await user.click(within(picker).getByRole('button', { name: /\+919000000002/ }));
    expect(portal.usageSummary).toHaveBeenLastCalledWith('line-2');
    expect(within(picker).getByRole('button', { name: /\+919000000002/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('warns at 80% and 100% usage', async () => {
    portal.usageSummary.mockResolvedValue(
      summary('line-1', {
        usage: [
          {
            type: 'DATA',
            unit: 'MB',
            used: 8704,
            total: 10240,
            remaining: 1536,
            percent: 85,
            unlimited: false,
            level: 'WARNING',
          },
          {
            type: 'SMS',
            unit: 'SMS',
            used: 100,
            total: 100,
            remaining: 0,
            percent: 100,
            unlimited: false,
            level: 'EXHAUSTED',
          },
        ],
      }),
    );
    renderPage();
    const alert = await screen.findByRole('status');
    expect(alert).toHaveTextContent('You have used 85% of your data allowance.');
    expect(alert).toHaveTextContent('You have used all of your SMS allowance.');
  });

  it('shows postpaid amount due and next bill date', async () => {
    portal.usageSummary.mockResolvedValue(
      summary('line-1', {
        account: {
          id: 'acc-1',
          accountNumber: 'ACC-1',
          type: 'POSTPAID',
          balance: 749,
          creditLimit: 5000,
          nextBillDate: '2027-02-05T00:00:00.000Z',
        },
        validity: {
          startsAt: '2027-01-05T00:00:00.000Z',
          endsAt: null,
          daysLeft: null,
          autoRenew: true,
        },
      }),
    );
    renderPage();
    expect(await screen.findByText('Amount due')).toBeInTheDocument();
    expect(screen.getByText('₹749.00')).toBeInTheDocument();
    expect(screen.getByText(/Next bill on/)).toBeInTheDocument();
    expect(screen.getByText('Renews monthly')).toBeInTheDocument();
  });

  it('handles a line with no active plan', async () => {
    portal.usageSummary.mockResolvedValue(summary('line-1', { plan: null, validity: null }));
    renderPage();
    expect(await screen.findByText('No active plan')).toBeInTheDocument();
    expect(screen.getByText('Choose a plan to get started')).toBeInTheDocument();
  });

  it('shows an empty state when the customer has no numbers', async () => {
    portal.myProfile.mockResolvedValue({ ...profile, accounts: [] });
    renderPage();
    expect(await screen.findByText('No mobile numbers yet')).toBeInTheDocument();
    expect(portal.usageSummary).not.toHaveBeenCalled();
  });

  it('shows an error with retry when the summary fails', async () => {
    portal.usageSummary.mockRejectedValueOnce(new Error('Usage service unavailable'));
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByText('Usage service unavailable')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Smart 299')).toBeInTheDocument();
  });

  it('uses the sample customer only while the Sample button is on', async () => {
    sampleMode.set(true);
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Hello, Kavya' })).toBeInTheDocument();
    expect(
      await screen.findByText(SAMPLE_SUMMARIES['sample-line-1'].plan!.name),
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/of your data allowance/);
    expect(portal.myProfile).not.toHaveBeenCalled();
    expect(portal.usageSummary).not.toHaveBeenCalled();
  });
});
