import { useEffect, useRef, useState } from 'react';
import { formatFyLabel } from '../core/format';
import type { Issue, Severity } from '../core/types';
import { LoadingSkeleton } from './LoadingSkeleton';

interface IssueListProps {
  issues: Issue[];
  highlightedIssueId: string | null;
}

const SEVERITY_LABELS: Record<Severity, string> = {
  check: 'Check',
  fixed: 'Adjusted',
  missing: 'Missing',
  rejected: 'Skipped',
};

const CONFIDENCE_LABELS: Record<Issue['confidence'], string> = {
  certain: 'Certain',
  likely: 'Likely',
  unknown: 'Needs checking',
};

export function IssueList({ issues, highlightedIssueId }: IssueListProps) {
  const [filter, setFilter] = useState<'all' | Severity>('all');
  const [isFiltering, setIsFiltering] = useState(false);
  const [showAll, setShowAll] = useState(issues.length <= 25);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleFilterChange = (next: 'all' | Severity) => {
    if (next === filter) return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setFilter(next);
    setIsFiltering(true);
    timerRef.current = window.setTimeout(() => {
      setIsFiltering(false);
    }, 200);
  };

  const filtered = filter === 'all' ? issues : issues.filter((i) => i.severity === filter);
  const visible = showAll ? filtered : filtered.slice(0, 20);
  const hiddenCount = filtered.length - visible.length;

  return (
    <section className="section-block section-card anim-in" id="issues" aria-labelledby="issues-heading">
      <div className="section-header-row">
        <div>
          <h2 id="issues-heading" className="section-title">
            Data issues and adjustments ({issues.length})
          </h2>
          <p className="section-sub">
            Nothing is changed silently. Every merge, conversion, gap, and warning is listed with the original value.
          </p>
        </div>
      </div>

      {issues.length === 0 ? (
        <p className="clean-state">No data issues or missing years were detected in this file.</p>
      ) : (
        <>
          <div className="filter-pills" role="group" aria-label="Filter issues">
            {(['all', 'check', 'fixed', 'missing', 'rejected'] as const).map((key) => {
              const count =
                key === 'all'
                  ? issues.length
                  : issues.filter((i) => i.severity === key).length;
              if (key !== 'all' && count === 0) return null;
              return (
                <button
                  key={key}
                  type="button"
                  className={`filter-pill ${filter === key ? 'active' : ''}`}
                  aria-pressed={filter === key}
                  onClick={() => handleFilterChange(key)}
                >
                  {key === 'all' ? 'All' : SEVERITY_LABELS[key]} ({count})
                </button>
              );
            })}
          </div>

          {isFiltering ? (
            <LoadingSkeleton variant="issues" label="Filtering issues" />
          ) : (
            <ul className="issue-list">
              {visible.map((issue, idx) => (
                <li
                  key={issue.id}
                  id={`issue-${issue.id}`}
                  tabIndex={-1}
                  style={{ '--i': Math.min(idx, 8) } as React.CSSProperties}
                  className={`issue-card issue-sev-${issue.severity} anim-in ${
                    highlightedIssueId === issue.id ? 'issue-card-highlighted' : ''
                  }`}
                >
                <div className="issue-card-top">
                  <span className={`badge badge-${issue.severity}`}>
                    {SEVERITY_LABELS[issue.severity]}
                  </span>
                  <span className="confidence-pill">
                    Confidence: {CONFIDENCE_LABELS[issue.confidence]}
                  </span>
                  {issue.year && (
                    <span className="pill-subtle num">{formatFyLabel(issue.year)}</span>
                  )}
                  {issue.filingIds.map((fid) => (
                    <span key={fid} className="filing-chip">
                      {fid}
                    </span>
                  ))}
                </div>

                <h3 className="issue-title">{issue.title}</h3>
                <p className="issue-detail">{issue.detail}</p>

                {(issue.original || issue.used) && (
                  <dl className="issue-diff">
                    {issue.original && (
                      <div>
                        <dt>Original</dt>
                        <dd>{issue.original}</dd>
                      </div>
                    )}
                    {issue.used && (
                      <div>
                        <dt>Value used</dt>
                        <dd>{issue.used}</dd>
                      </div>
                    )}
                  </dl>
                )}
              </li>
            ))}
            </ul>
          )}

          {!isFiltering && hiddenCount > 0 && (
            <button
              type="button"
              className="secondary-btn expand-btn"
              onClick={() => setShowAll(true)}
            >
              Show {hiddenCount} more issue{hiddenCount === 1 ? '' : 's'}
            </button>
          )}
        </>
      )}
    </section>
  );
}
