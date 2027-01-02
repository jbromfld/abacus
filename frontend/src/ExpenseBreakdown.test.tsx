import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { api } from './api';
import ExpenseBreakdown from './ExpenseBreakdown';
vi.mock('./api', async (original) => ({
  ...(await original<typeof import('./api')>()),
  api: vi.fn(),
}));
vi.mock('recharts', async (original) => ({
  ...(await original<typeof import('recharts')>()),
  ResponsiveContainer: () => null,
}));
const props = {
  month: '2026-11',
  actualMonth: '2026-10',
  currentActual: false,
  onCurrentActualChange: vi.fn(),
  currency: 'USD',
  revision: 0,
};
beforeEach(() => {
  vi.mocked(api).mockReset();
  props.onCurrentActualChange.mockReset();
  vi.mocked(api).mockImplementation(async (path) => {
    const params = new URLSearchParams(path.split('?')[1]);
    return {
      start: params.get('start'),
      end: params.get('end'),
      basis: params.get('basis'),
      charges: 0,
      refunds: 0,
      net: 0,
      entry_count: 0,
      categories: [],
      entries: [],
      months: [],
    };
  });
});
it('uses the selected month as the default and lets a date range override it', async () => {
  render(<ExpenseBreakdown {...props} />);
  await screen.findByText('No recorded expenses in this range');
  const start = screen.getByLabelText('Breakdown start');
  const end = screen.getByLabelText('Breakdown end');
  expect(start).toHaveValue('2026-10-01');
  expect(end).toHaveValue('2026-10-31');
  fireEvent.change(start, { target: { value: '2028-02-03' } });
  fireEvent.change(end, { target: { value: '2028-02-18' } });
  await waitFor(() =>
    expect(
      vi
        .mocked(api)
        .mock.calls.some(([path]) =>
          path.includes('start=2028-02-03&end=2028-02-18'),
        ),
    ).toBe(true),
  );
  fireEvent.click(
    screen.getByRole('button', { name: 'Reset to selected month' }),
  );
  expect(start).toHaveValue('2026-10-01');
  expect(end).toHaveValue('2026-10-31');
});
it('separates category charts from the entries pane while retaining the chosen category and range', async () => {
  const data = {
    start: '2026-10-01',
    end: '2026-10-31',
    basis: 'actual',
    charges: 1000,
    refunds: 0,
    net: 1000,
    entry_count: 1,
    categories: [
      {
        category_id: 'food',
        name: 'Dining',
        charges: 1000,
        refunds: 0,
        net: 1000,
        entry_count: 1,
      },
    ],
    entries: [
      {
        id: 'one',
        record_id: 'one',
        date: '2026-10-03',
        month: '2026-10',
        description: 'Synthetic meal',
        category_id: 'food',
        category_name: 'Dining',
        kind: 'purchase',
        amount: 1000,
        signed_amount: 1000,
        account_name: 'Synthetic card',
      },
    ],
    months: [],
  };
  vi.mocked(api).mockResolvedValue(data);
  const show = vi.fn();
  const showBreakdown = vi.fn();
  const { container, rerender } = render(
    <ExpenseBreakdown {...props} onShowEntries={show} />,
  );
  await waitFor(() =>
    expect(
      container.querySelector('.category-breakdown-row'),
    ).toBeInTheDocument(),
  );
  const category = container.querySelector<HTMLButtonElement>(
    '.category-breakdown-row',
  )!;
  expect(screen.queryByText('Synthetic meal')).not.toBeInTheDocument();
  fireEvent.click(category);
  expect(show).toHaveBeenCalledOnce();
  rerender(
    <ExpenseBreakdown
      {...props}
      view="entries"
      onShowEntries={show}
      onShowBreakdown={showBreakdown}
    />,
  );
  expect(await screen.findByText('Synthetic meal')).toBeInTheDocument();
  expect(
    container.querySelector('.category-breakdown-row'),
  ).not.toBeInTheDocument();
  expect(screen.getByLabelText('Breakdown start')).toHaveValue('2026-10-01');
  fireEvent.click(screen.getByRole('button', { name: 'All categories' }));
  expect(showBreakdown).toHaveBeenCalledOnce();
  rerender(<ExpenseBreakdown {...props} view="breakdown" />);
  expect(
    screen.getByRole('heading', { name: 'Expense breakdown' }),
  ).toBeInTheDocument();
  expect(
    container.querySelector('.category-breakdown-row'),
  ).toBeInTheDocument();
});
