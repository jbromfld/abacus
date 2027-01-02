import { money, monthLabel } from './api';

export type SpendingComparison = {
  previous_month: string;
  month: string;
  previous_status: string;
  current_status: string;
  totals: SpendingChange;
  accounts: SpendingChange[];
  categories: SpendingChange[];
  budget_impact?: {
    month: string;
    planned_income_minor: number | null;
    actual_spending_minor: number | null;
    room_after_recorded_spending_minor: number | null;
  }[];
  credit_card_coverage?: {
    account_id: string;
    name: string;
    imported: boolean;
  }[];
};
type SpendingChange = {
  name: string;
  previous_minor: number | null;
  current_minor: number | null;
  change_minor: number | null;
};

export default function AdvisorComparison({
  comparison,
  currency,
  projectedCards = [],
  periodDescription = 'Latest two finished months through the selected month.',
}: {
  comparison: SpendingComparison;
  currency: string;
  projectedCards?: { name: string; projected: number; actual: number | null }[];
  periodDescription?: string;
}) {
  const fmt = (value: number | null) =>
    value === null ? 'Unknown' : money(value, currency);
  const rows = (values: SpendingChange[], label: string) => (
    <div className="table-scroll" tabIndex={0} role="region" aria-label={label}>
      <table>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th>Recorded spending</th>
            <th>{monthLabel(comparison.previous_month, true)}</th>
            <th>{monthLabel(comparison.month, true)}</th>
            <th>Change</th>
          </tr>
        </thead>
        <tbody>
          {values.map((row) => (
            <tr key={row.name}>
              <th>{row.name}</th>
              <td>{fmt(row.previous_minor)}</td>
              <td>{fmt(row.current_minor)}</td>
              <td>
                {row.change_minor !== null && row.change_minor > 0 ? '+' : ''}
                {fmt(row.change_minor)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  return (
    <>
      <section className="panel">
        <div className="section-head">
          <div>
            <h2>What changed this month?</h2>
            <p>
              {monthLabel(comparison.previous_month, true)} →{' '}
              {monthLabel(comparison.month, true)} · recorded transactions
            </p>
          </div>
        </div>
        <div className="advisor-context">
          <p>
            {periodDescription} Purchases and fees minus refunds, grouped by
            transaction date. Card payments and transfers are excluded. Month
            completion reflects tracked bills due that month and linked card
              bills due the following month; imports do not establish completion.
              Incomplete imports can understate spending.
          </p>
          {(comparison.previous_status !== 'complete' ||
            comparison.current_status !== 'complete') && (
            <p className="notice" role="status">
              {monthLabel(comparison.previous_month)}:{' '}
              {comparison.previous_status}. {monthLabel(comparison.month)}:{' '}
              {comparison.current_status}. A month stays partial while tracked
              bills due that month or linked card bills due the next month are
              unpaid.
            </p>
          )}
          {comparison.credit_card_coverage?.some((card) => !card.imported) && (
            <p className="notice" role="status">
              Current month totals and changes are unavailable for cards without
              an imported statement. Import each card’s statement to compare its
              actual spending with the estimate.
            </p>
          )}
          {rows(
            [comparison.totals, ...comparison.accounts],
            'By bank or card account',
          )}
          {projectedCards.length > 0 && (
            <section
              className="card-bill-comparison"
              aria-label="Credit card bill actual versus estimate"
            >
              <h3>Credit card bills: actual vs estimate</h3>
              <p>
                Recorded card purchases and fees compared with each linked bill
                estimate for {monthLabel(comparison.month, true)}.
              </p>
              <div
                className="table-scroll"
                tabIndex={0}
                role="region"
                aria-label="Credit card actual spending versus projected bill"
              >
                <table>
                  <thead>
                    <tr>
                      <th>Credit card</th>
                      <th>Estimate</th>
                      <th>Actual charges</th>
                      <th>Over estimate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projectedCards.map((card) => {
                      const over =
                        card.actual === null
                          ? null
                          : card.actual - card.projected;
                      return (
                        <tr
                          key={card.name}
                          className={
                            over !== null && over > 0
                              ? 'over-budget'
                              : undefined
                          }
                        >
                          <th>{card.name}</th>
                          <td>{fmt(card.projected)}</td>
                          <td>
                            {card.actual === null
                              ? 'Not imported'
                              : fmt(card.actual)}
                          </td>
                          <td>
                            {over === null
                              ? 'Not imported'
                              : over > 0
                                ? `${fmt(over)} over`
                                : over < 0
                                  ? `${fmt(-over)} under`
                                  : 'On estimate'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {projectedCards.some(
                (card) => card.actual !== null && card.actual > card.projected,
              ) && (
                <p className="notice danger" role="status">
                  One or more cards are over their estimated bill amount.
                </p>
              )}
            </section>
          )}
          <details>
            <summary>Category changes</summary>
            {rows(comparison.categories, 'By category')}
          </details>
          <p>
            These are recorded charges and debits, not forecast allowances,
            statement balances, or proof of why spending changed. Partial status
            means a tracked bill due that month or a linked card bill due the
            following month is unpaid.
          </p>
        </div>
      </section>
      {comparison.budget_impact && (
        <section className="panel">
          <div className="section-head">
            <div>
              <h2>Calculated budget impact</h2>
              <p>
                Planned income less recorded spending · same two finished months
              </p>
            </div>
          </div>
          <div className="advisor-context">
            <div
              className="table-scroll"
              tabIndex={0}
              role="region"
              aria-label="Budget impact from recorded spending"
            >
              <table>
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Planned income</th>
                    <th>Recorded spending</th>
                    <th>Room after recorded spending</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.budget_impact.map((row) => (
                    <tr key={row.month}>
                      <th>{monthLabel(row.month, true)}</th>
                      <td>{fmt(row.planned_income_minor)}</td>
                      <td>{fmt(row.actual_spending_minor)}</td>
                      <td>{fmt(row.room_after_recorded_spending_minor)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              Uses actual charges and debits instead of forecast expense
              allowances. Income is your plan, not verified deposits. Month
              status reflects tracked bill payments, not transaction import
              coverage. This is not a bank balance or an achieved savings
              increase.
            </p>
          </div>
        </section>
      )}
    </>
  );
}
