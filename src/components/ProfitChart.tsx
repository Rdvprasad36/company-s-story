import { useEffect, useRef, useState } from 'react';
import { formatFyLabel, formatInrCompact, formatLakhsExact } from '../core/format';
import type { YearRecord } from '../core/types';
import { LoadingSkeleton } from './LoadingSkeleton';

interface ProfitChartProps {
  years: YearRecord[];
  onJumpToIssue: (issueId: string) => void;
}

export function ProfitChart({ years, onJumpToIssue }: ProfitChartProps) {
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
    (y) => y.profit !== null || y.isMissingAccounts
  );

  if (chartYears.length === 0) return null;

  const maxPos = Math.max(
    1,
    ...chartYears.map((y) => (y.profit && y.profit.valueInr > 0 ? y.profit.valueInr : 0))
  );
  const maxNeg = Math.max(
    0,
    ...chartYears.map((y) => (y.profit && y.profit.valueInr < 0 ? Math.abs(y.profit.valueInr) : 0))
  );
  const totalSpan = maxPos + maxNeg || 1;
  // Percentages for vertical split (positive zone vs negative zone)
  const posZonePct = Math.max(55, (maxPos / totalSpan) * 100);
  const negZonePct = 100 - posZonePct;

  return (
    <section className="section-block section-card anim-in" id="profit" aria-labelledby="profit-heading">
      <div className="section-header-row">
        <div>
          <h2 id="profit-heading" className="section-title">
            Profit and loss by year
          </h2>
          <p className="section-sub">
            Shown separately from sales so smaller profits and losses stay easy to read.
          </p>
        </div>
        <div className="segmented-toggle" role="tablist" aria-label="Profit display">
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
        <LoadingSkeleton variant={switchingTo} label={`Loading profit ${switchingTo}`} />
      ) : view === 'chart' ? (
        <div className="chart-shell">
          <div className="diverging-chart" role="img" aria-label="Annual profit and loss bar chart">
            {chartYears.map((y, idx) => {
              const fyShort = y.fy.replace(/^20/, '');

              if (y.isMissingAccounts || !y.profit) {
                return (
                  <div key={y.fy} className="div-col div-col-gap" style={{ '--i': idx } as React.CSSProperties}>
                    <span className="div-value div-value-gap">Not filed</span>
                    <div className="div-track div-track-gap">
                      <div className="bar-fill-gap" aria-hidden="true" />
                    </div>
                    <span className="bar-label num">FY {fyShort}</span>
                  </div>
                );
              }

              const val = y.profit.valueInr;
              const isLoss = val < 0;
              const firstIssue = y.profit.issueIds[0];

              const posHeightPct = !isLoss ? Math.max(4, (val / maxPos) * 100) : 0;
              const negHeightPct = isLoss && maxNeg > 0 ? Math.max(8, (Math.abs(val) / maxNeg) * 100) : 0;

              return (
                <div key={y.fy} className="div-col" style={{ '--i': idx } as React.CSSProperties}>
                  <span className={`div-value num ${isLoss ? 'text-loss' : 'text-profit'}`}>
                    {formatInrCompact(val)}
                    {y.profit.unitCorrected && firstIssue && (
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
                  <div className="div-track">
                    <div
                      className="div-pos-zone"
                      style={{ '--pos-zone': `${posZonePct.toFixed(1)}%` } as React.CSSProperties}
                    >
                      {!isLoss && (
                        <div
                          className={`div-bar div-bar-profit ${y.profit.unitCorrected ? 'bar-fill-doubt' : ''}`}
                          style={{ '--pct': `${posHeightPct.toFixed(1)}%` } as React.CSSProperties}
                        />
                      )}
                    </div>
                    <div className="div-zero-line" aria-hidden="true" />
                    <div
                      className="div-neg-zone"
                      style={{ '--neg-zone': `${negZonePct.toFixed(1)}%` } as React.CSSProperties}
                    >
                      {isLoss && (
                        <div
                          className="div-bar div-bar-loss"
                          style={{ '--pct': `${negHeightPct.toFixed(1)}%` } as React.CSSProperties}
                        />
                      )}
                    </div>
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
              <span className="swatch swatch-profit" /> Profit (+)
            </span>
            <span className="legend-item">
              <span className="swatch swatch-loss" /> Loss (−)
            </span>
            <span className="legend-item">
              <span className="swatch swatch-doubt" /> * Unit label adjusted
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
                <th className="num">Profit / loss</th>
                <th className="num">Exact (lakhs)</th>
                <th>Filing</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {chartYears.map((y) => (
                <tr key={y.fy} className={y.isMissingAccounts ? 'row-gap' : ''}>
                  <td className="num">{formatFyLabel(y.fy)}</td>
                  <td
                    className={`num ${
                      y.profit ? (y.profit.valueInr < 0 ? 'text-loss' : 'text-profit') : ''
                    }`}
                  >
                    {y.profit ? formatInrCompact(y.profit.valueInr) : 'Not filed'}
                  </td>
                  <td className="num">
                    {y.profit ? formatLakhsExact(y.profit.valueInr) : '—'}
                  </td>
                  <td>
                    {y.profit ? (
                      <span className="filing-chip">{y.profit.filingId}</span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="note-cell">
                    {y.isMissingAccounts && 'Missing from this file'}
                    {y.profit?.isRevised && 'Revised accounts'}
                    {y.profit?.unitCorrected && (
                      <button
                        type="button"
                        className="inline-issue-link"
                        onClick={() => onJumpToIssue(y.profit!.issueIds[0])}
                      >
                        Unit read as crores (was {y.profit.originalLabel})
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
