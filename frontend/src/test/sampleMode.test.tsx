import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AxiosAdapter } from 'axios';
import { afterEach, describe, expect, it } from 'vitest';
import { SampleDataButton } from '../components/layout/SampleDataButton';
import { useSampleData } from '../hooks/useSampleMode';
import { api } from '../services/api';
import { SAMPLE_HEADER, sampleMode } from '../services/sampleMode';

afterEach(() => sampleMode.set(false));

function SampleList() {
  const items = useSampleData(['first sample', 'second sample']);
  return <p>{items.length ? items.join(', ') : 'No data'}</p>;
}

describe('Sample button', () => {
  it('is off by default, so pages show no sample data', () => {
    render(
      <>
        <SampleDataButton />
        <SampleList />
      </>,
    );
    expect(screen.getByRole('button', { name: 'Sample' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('No data')).toBeInTheDocument();
  });

  it('fills sample data when pressed and hides it again on a second press', async () => {
    const user = userEvent.setup();
    render(
      <>
        <SampleDataButton />
        <SampleList />
      </>,
    );
    const button = screen.getByRole('button', { name: 'Sample' });
    await user.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('first sample, second sample')).toBeInTheDocument();
    await user.click(button);
    expect(screen.getByText('No data')).toBeInTheDocument();
  });

  it('asks the API for sample data only while it is on', async () => {
    const seen: Array<string | undefined> = [];
    const adapter: AxiosAdapter = async (config) => {
      seen.push(config.headers.get(SAMPLE_HEADER) as string | undefined);
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
    };
    await api.get('/x', { adapter });
    sampleMode.set(true);
    await api.get('/x', { adapter });
    expect(seen).toEqual([undefined, '1']);
  });
});
