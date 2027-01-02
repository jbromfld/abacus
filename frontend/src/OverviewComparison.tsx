import { useEffect, useState } from 'react';
import { api } from './api';
import type { Account, Forecast, Recurring } from './api';
import AdvisorComparison from './AdvisorComparison';
import type { SpendingComparison } from './AdvisorComparison';

export default function OverviewComparison({
  currency,
  revision,
  recurring = [],
  accounts = [],
}: {
  currency: string;
  revision: number;
  recurring?: Recurring[];
  accounts?: Account[];
}) {
  const [comparison, setComparison] = useState<SpendingComparison | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [forecast, setForecast] = useState<Forecast | null>(null);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    api<{ comparison: SpendingComparison | null }>(
      '/spending/comparison',
      'GET',
      undefined,
      controller.signal,
    )
      .then((value) => {
        if (active) {
          setComparison(value.comparison);
          setError('');
          setLoading(false);
        }
      })
      .catch((e) => {
        if (active && e.name !== 'AbortError') {
          setError(e.message);
          setLoading(false);
        }
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [revision, refresh]);
  const comparisonMonth = comparison?.month;
  useEffect(() => {
    if (!comparisonMonth) return;
    let active = true;
    api<Forecast>(`/forecast?month=${comparisonMonth}`)
      .then((value) => {
        if (active) setForecast(value);
      })
      .catch(() => {
        if (active) setForecast(null);
      });
    return () => {
      active = false;
    };
  }, [comparisonMonth, revision, refresh]);
  useEffect(() => {
    const visible = () => {
      if (!document.hidden) setRefresh((n) => n + 1);
    };
    const timer = setInterval(visible, 300000);
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('focus', visible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', visible);
      window.removeEventListener('focus', visible);
    };
  }, []);
  return (
    <>
      {error && (
        <div className="notice danger" role="alert">
          Could not refresh the spending comparison. {error}{' '}
          <button
            className="text-button"
            onClick={() => setRefresh((n) => n + 1)}
          >
            Retry comparison
          </button>
        </div>
      )}
      {comparison ? (
        <AdvisorComparison
          comparison={comparison}
          currency={currency}
          projectedCards={
            forecast
              ? recurring
                  .filter(
                    (item) =>
                      item.kind === 'payable' &&
                      item.account_id &&
                      accounts.some(
                        (account) =>
                          account.id === item.account_id &&
                          account.account_type === 'credit_card',
                      ) &&
                      forecast.lines.some((line) => line.id === item.id),
                  )
                  .map((item) => {
                    const account = accounts.find(
                      (candidate) => candidate.id === item.account_id,
                    );
                    const name = account?.name ?? item.name;
                    const imported = comparison.credit_card_coverage?.some(
                      (row) =>
                        row.account_id === item.account_id && row.imported,
                    );
                    return {
                      name,
                      projected: forecast.lines.find(
                        (line) => line.id === item.id,
                      )!.amount,
                      actual: imported
                        ? (comparison.accounts.find((row) => row.name === name)
                            ?.current_minor ?? 0)
                        : null,
                    };
                  })
              : []
          }
          periodDescription="Latest two bill-complete months within the last 12 finished calendar months, independent of the selected forecast month."
        />
      ) : loading ? (
        <section className="panel">
          <div className="section-head">
            <div>
              <h2>What changed this month?</h2>
              <p role="status">Finding the latest two complete months…</p>
            </div>
          </div>
        </section>
      ) : (
        !error && (
          <section className="panel">
            <div className="section-head">
              <div>
                <h2>What changed this month?</h2>
                <p role="status">
                  Two bill-complete months aren’t available in the last 12
                  finished calendar months. Linked credit card bills due the
                  following month must be paid before a month is complete.
                </p>
              </div>
            </div>
          </section>
        )
      )}
    </>
  );
}
