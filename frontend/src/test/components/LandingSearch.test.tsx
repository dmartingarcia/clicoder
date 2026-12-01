import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen, fireEvent, act } from '@testing-library/react';
import { renderWithProviders } from '../helpers';
import { LandingSearch } from '@/components/landing/LandingSearch';

const result = (code: string, description: string) => ({
  code,
  description,
  type: 'diagnosis',
  metadata: {},
});

function mockSearch(results: unknown[]) {
  global.fetch = vi
    .fn()
    .mockResolvedValue({ ok: true, json: async () => ({ results }) } as Response);
}

async function typeAndWait(value: string) {
  fireEvent.change(screen.getByRole('searchbox'), { target: { value } });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(300);
  });
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('LandingSearch', () => {
  it('shows suggestions before typing and fills the box when one is clicked', () => {
    mockSearch([]);
    renderWithProviders(<LandingSearch />);
    fireEvent.click(screen.getByRole('button', { name: 'J45' }));
    expect(screen.getByRole('searchbox')).toHaveValue('J45');
  });

  it('does not query the API below 2 characters', async () => {
    mockSearch([]);
    renderWithProviders(<LandingSearch />);
    await typeAndWait('a');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('lists results as links to the code page', async () => {
    mockSearch([result('J45', 'Asma'), result('J45.2', 'Asma leve intermitente')]);
    renderWithProviders(<LandingSearch />);
    await typeAndWait('asma');
    expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('q=asma'));
    expect(screen.getByRole('link', { name: /J45\.2/ })).toHaveAttribute('href', '/codes/J45.2');
  });

  it('shows a substance found by name, flagged as such, linking to its first code', async () => {
    mockSearch([
      {
        code: 'T40.2X1',
        description: 'hidromorfona',
        type: 'chemical',
        metadata: { all_codes: ['T40.2X1'] },
      },
      result('T40.2X1', 'Envenenamiento por otros opiáceos'),
    ]);
    renderWithProviders(<LandingSearch />);
    await typeAndWait('hidromorfona');
    expect(screen.getByText('Sustancia')).toBeInTheDocument();
    const enlaces = screen.getAllByRole('link', { name: /T40\.2X1/ });
    expect(enlaces).toHaveLength(2);
    expect(enlaces[0]).toHaveAttribute('href', '/codes/T40.2X1');
  });

  it('debounces: only the last term is queried', async () => {
    mockSearch([result('J45', 'Asma')]);
    renderWithProviders(<LandingSearch />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'as' } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    await typeAndWait('asma');
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('says so when nothing matches', async () => {
    mockSearch([]);
    renderWithProviders(<LandingSearch />);
    await typeAndWait('zzzz');
    expect(screen.getByText(/Sin resultados para «zzzz»/)).toBeInTheDocument();
  });
});
