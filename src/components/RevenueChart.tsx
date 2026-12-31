import { useEffect, useRef, useState } from 'react';
import { formatFyLabel, formatInrCompact, formatLakhsExact } from '../core/format';
import type { YearRecord } from '../core/types';
import { LoadingSkeleton } from './LoadingSkeleton';

interface RevenueChartProps {
  years: YearRecord[];
  onJumpToIssue: (issueId: string) => void;
}

export function RevenueChart({ years, onJumpToIssue }: RevenueChartProps) {
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const [switchingTo, setSwitchingTo] = useState<'chart' | 'table' | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleSwitchView = (next: 'chart' | 'table') => {
    if (next === view || switchingTo === next) return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setSwitchingTo(next);
    timerRef.current = window.setTimeout(() => {
      setView(next);
      setSwitchingTo(null);
    }, 220);
  };

  const chartYears = years.filter(
    (y) => y.revenue !== null || y.isMissingAccounts
  );

  if (chartYears.length === 0) return null;

  const maxRevenue = Math.max(
    1,
    ...chartYears.map((y) => (y.revenue ? Math.max(0, y.revenue.valueInr) : 0))
  );

  return (
    <section className="section-block section-card anim-in" id="revenue" aria-labelledby="revenue-heading">
      <div className="section-header-row">
        <div>
          <h2 id="revenue-heading" className="section-title">
            Sales (revenue) by year
          </h2>
          <p className="section-sub">
            Total sales in each April–March financial year. Corrected values carry an amber marker.
          </p>
        </div>
        <div className="segmented-toggle" role="tablist" aria-label="Revenue display">
          <button
            type="button"
            role="tab"
            aria-selected={view === 'chart'}
            className={view === 'chart' ? 'active' : ''}
            onClick={() => handleSwitchView('chart')}
          >
            Chart
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'table'}
            className={view === 'table' ? 'active' : ''}
            onClick={() => handleSwitchView('table')}
          >
            Table
          </button>
        </div>
      </div>

      {switchingTo ? (
        <LoadingSkeleton variant={switchingTo} label={`Loading sales ${switchingTo}`} />
      ) : view === 'chart' ? (
        <div className="chart-shell">
          <div className="bar-chart bar-chart-revenue" role="img" aria-label="Annual sales bar chart">
            {chartYears.map((y, idx) => {
              const fyShort = y.fy.replace(/^20/, '');
              if (y.isMissingAccounts || !y.revenue) {
                return (
                  <div key={y.fy} className="bar-col bar-col-gap" style={{ '--i': idx } as React.CSSProperties}>
                    <span className="bar-value bar-value-gap">Not filed</span>
                    <div className="bar-track bar-track-gap" title={`No accounts in file for ${formatFyLabel(y.fy)}`}>
                      <div className="bar-fill-gap" aria-hidden="true" />
                    </div>
                    <span className="bar-label num">FY {fyShort}</span>
                  </div>
                );
              }

              const pct = Math.max(2, (Math.max(0, y.revenue.valueInr) / maxRevenue) * 100);
              const firstIssue = y.revenue.issueIds[0];

              return (
                <div key={y.fy} className="bar-col" style={{ '--i': idx } as React.CSSProperties}>
                  <span className="bar-value num">
                    {formatInrCompact(y.revenue.valueInr)}
                    {y.revenue.unitCorrected && firstIssue && (
                      <button
                        type="button"
                        className="amber-dot"
                        title="Unit corrected — view issue"
                        aria-label={`View unit correction note for ${formatFyLabel(y.fy)}`}
                        onClick={() => onJumpToIssue(firstIssue)}
                      >
                        *
                      </button>
                    )}
                  </span>
                  <div className="bar-track">
                    <div
                      className={`bar-fill bar-fill-blue ${y.revenue.unitCorrected ? 'bar-fill-doubt' : ''}`}
                      style={{ '--pct': `${pct.toFixed(1)}%` } as React.CSSProperties}
                    />
                  </div>
                  <span className="bar-label num">
                    FY {fyShort}
                    {y.isPartialFirstYear && <span className="label-note">partial</span>}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="chart-legend">
            <span className="legend-item">
              <span className="swatch swatch-blue" /> Sales (as filed / revised)
            </span>
            <span className="legend-item">
              <span className="swatch swatch-doubt" /> * Unit label adjusted (see note)
            </span>
            <span className="legend-item">
              <span className="swatch swatch-gap" /> Not filed in this data
            </span>
          </div>
        </div>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Financial year</th>
                <th className="num">Sales (readable)</th>
                <th className="num">Sales (lakhs)</th>
                <th>Filing</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {chartYears.map((y) => (
                <tr key={y.fy} className={y.isMissingAccounts ? 'row-gap' : ''}>
                  <td className="num">{formatFyLabel(y.fy)}</td>
                  <td className="num">
                    {y.revenue ? formatInrCompact(y.revenue.valueInr) : 'Not filed'}
                  </td>
                  <td className="num">
                    {y.revenue ? formatLakhsExact(y.revenue.valueInr) : '—'}
                  </td>
                  <td>
                    {y.revenue ? (
                      <span className="filing-chip">{y.revenue.filingId}</span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="note-cell">
                    {y.isMissingAccounts && 'Missing from this file'}
                    {y.isPartialFirstYear && 'Partial first year'}
                    {y.revenue?.isRevised && 'Revised accounts'}
                    {y.revenue?.unitCorrected && (
                      <button
                        type="button"
                        className="inline-issue-link"
                        onClick={() => onJumpToIssue(y.revenue!.issueIds[0])}
                      >
                        Unit read as crores (was {y.revenue.originalLabel})
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
