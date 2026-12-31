import { useState } from 'react';
import { formatDate, formatFyLabel, formatInrCompact } from '../core/format';
import type { YearRecord } from '../core/types';

interface TimelineProps {
  years: YearRecord[];
  onJumpToIssue: (issueId: string) => void;
}

export function Timeline({ years, onJumpToIssue }: TimelineProps) {
  const [showAllYears, setShowAllYears] = useState(years.length <= 12);
  const newestFirst = [...years].reverse();
  const visibleYears = showAllYears ? newestFirst : newestFirst.slice(0, 10);
  const hiddenCount = newestFirst.length - visibleYears.length;

  return (
    <section className="section-block section-card anim-in" id="timeline" aria-labelledby="timeline-heading">
      <div className="section-header-row">
        <div>
          <h2 id="timeline-heading" className="section-title">
            Year by year
          </h2>
          <p className="section-sub">
            Newest first. The hatched break marks a year with no accounts in this file.
          </p>
        </div>
      </div>

      <ol className="spine-list">
        {visibleYears.map((y) => {
          const isGap = y.isMissingAccounts || y.isLatestEndedUnfiled;
          return (
            <li
              key={y.fy}
              className={`spine-item ${y.isMissingAccounts ? 'spine-item-gap' : ''} ${
                y.isLatestEndedUnfiled ? 'spine-item-ended' : ''
              }`}
            >
              <div className="spine-rail" aria-hidden="true">
                <span className={`spine-dot ${isGap ? 'spine-dot-gap' : ''}`} />
                <span className={`spine-line ${isGap ? 'spine-line-gap' : ''}`} />
              </div>

              <div className="spine-content">
                <div className="spine-top-row">
                  <h3 className="spine-fy num">{formatFyLabel(y.fy)}</h3>
                  <div className="spine-badges">
                    {y.isPartialFirstYear && <span className="pill-subtle">Partial first year</span>}
                    {y.isMissingAccounts && <span className="badge badge-missing">Not filed in this data</span>}
                    {y.isLatestEndedUnfiled && <span className="pill-subtle">Not in this file yet</span>}
                    {y.revenue?.isRevised && <span className="badge badge-fixed">Revised</span>}
                    {y.revenue?.unitCorrected && (
                      <button
                        type="button"
                        className="badge badge-check badge-btn"
                        onClick={() => onJumpToIssue(y.revenue!.issueIds[0])}
                      >
                        Unit adjusted
                      </button>
                    )}
                  </div>
                </div>

                <p className="spine-sentence">{y.sentence}</p>

                {(y.revenue || y.profit) && (
                  <div className="spine-figures">
                    {y.revenue && (
                      <span className="figure-pill">
                        Sales <strong className="num">{formatInrCompact(y.revenue.valueInr)}</strong>
                      </span>
                    )}
                    {y.profit && (
                      <span className="figure-pill">
                        {y.profit.valueInr < 0 ? 'Loss' : 'Profit'}{' '}
                        <strong
                          className={`num ${
                            y.profit.valueInr < 0 ? 'text-loss' : 'text-profit'
                          }`}
                        >
                          {formatInrCompact(Math.abs(y.profit.valueInr))}
                        </strong>
                      </span>
                    )}
                    {y.shareholders !== null && (
                      <span className="figure-pill">
                        Shareholders <strong className="num">{y.shareholders}</strong>
                      </span>
                    )}
                  </div>
                )}

                {y.events.length > 0 && (
                  <ul className="event-list">
                    {y.events.map((ev) => (
                      <li
                        key={`${ev.id}-${ev.filedIso ?? 'none'}`}
                        className={`event-row ${ev.dateDoubtful ? 'event-row-doubt' : ''}`}
                      >
                        <div className="event-meta">
                          <span className="event-date num">{formatDate(ev.filedIso)}</span>
                          <span className="filing-chip">{ev.id}</span>
                          {ev.dateDoubtful && (
                            <button
                              type="button"
                              className="badge badge-check badge-btn"
                              onClick={() => {
                                if (ev.issueIds[0]) onJumpToIssue(ev.issueIds[0]);
                              }}
                            >
                              Date doubtful
                            </button>
                          )}
                        </div>
                        <p className="event-summary">{ev.summary}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {hiddenCount > 0 && (
        <button
          type="button"
          className="secondary-btn expand-btn"
          onClick={() => setShowAllYears(true)}
        >
          Show {hiddenCount} older year{hiddenCount === 1 ? '' : 's'}
        </button>
      )}
    </section>
  );
}
