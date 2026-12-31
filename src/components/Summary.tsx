import { formatFyLabel, formatInrShort } from '../core/format';
import type { Issue, StoryResult } from '../core/types';

interface SummaryProps {
  story: StoryResult;
  onJumpToIssue: (issueId: string) => void;
  onJumpToAllIssues: () => void;
}

const SEVERITY_LABEL: Record<Issue['severity'], string> = {
  check: 'Check',
  rejected: 'Skipped',
  fixed: 'Adjusted',
  missing: 'Missing',
};

export function Summary({ story, onJumpToIssue, onJumpToAllIssues }: SummaryProps) {
  const { keyStats } = story;
  const checkCount = story.issues.filter((i) => i.severity === 'check').length;
  const fixedCount = story.issues.filter((i) => i.severity === 'fixed').length;
  const missingCount = story.issues.filter((i) => i.severity === 'missing').length;

  return (
    <header className="summary-section hero-card anim-in" id="summary">
      <div className="hero-accent-bar" aria-hidden="true" />
      <div className="eyebrow-row">
        <span className="eyebrow">Company filing register</span>
        <span className="span-pill">{story.spanLabel}</span>
      </div>

      <h1 className="company-title">{story.company}</h1>

      {story.sourceNote && (
        <p className="source-note">{story.sourceNote}</p>
      )}

      <div className="headline-block">
        {story.headline.map((sentence, idx) => (
          <p key={idx} className="headline-sentence">
            {sentence}
          </p>
        ))}
      </div>

      <dl className="stat-strip" aria-label="Key figures">
        <div className="stat-item stat-box stat-blue anim-in" style={{ '--i': 1 } as React.CSSProperties}>
          <dt>Latest sales {keyStats.latestFy ? `(${formatFyLabel(keyStats.latestFy)})` : ''}</dt>
          <dd className="num">
            {keyStats.latestRevenue ? formatInrShort(keyStats.latestRevenue.valueInr) : '—'}
          </dd>
        </div>
        <div
          className={`stat-item stat-box ${
            keyStats.latestProfit && keyStats.latestProfit.valueInr < 0
              ? 'stat-loss'
              : 'stat-profit'
          } anim-in`}
          style={{ '--i': 2 } as React.CSSProperties}
        >
          <dt>Latest profit {keyStats.latestFy ? `(${formatFyLabel(keyStats.latestFy)})` : ''}</dt>
          <dd
            className={`num ${
              keyStats.latestProfit
                ? keyStats.latestProfit.valueInr < 0
                  ? 'text-loss'
                  : 'text-profit'
                : ''
            }`}
          >
            {keyStats.latestProfit
              ? `${keyStats.latestProfit.valueInr < 0 ? 'Loss ' : ''}${formatInrShort(
                  Math.abs(keyStats.latestProfit.valueInr)
                )}`
              : '—'}
          </dd>
        </div>
        <div className="stat-item stat-box stat-slate anim-in" style={{ '--i': 3 } as React.CSSProperties}>
          <dt>Accounts years</dt>
          <dd className="num">
            {keyStats.yearCount}
            {keyStats.missingAccountsYears.length > 0 && (
              <span className="stat-sub"> (+{keyStats.missingAccountsYears.length} gap)</span>
            )}
          </dd>
        </div>
        <div className="stat-item stat-box stat-slate anim-in" style={{ '--i': 4 } as React.CSSProperties}>
          <dt>Filings read</dt>
          <dd className="num">
            {keyStats.filingCount}
            {keyStats.rawCount > keyStats.filingCount && (
              <span className="stat-sub"> (from {keyStats.rawCount})</span>
            )}
          </dd>
        </div>
      </dl>

      {story.issues.length > 0 && (
        <aside className="warning-box" aria-labelledby="warning-heading">
          <div className="warning-header">
            <div>
              <h2 id="warning-heading" className="warning-title">
                Check before relying on this
              </h2>
              <p className="warning-meta">
                {story.issues.length} data {story.issues.length === 1 ? 'note' : 'notes'} found
                {checkCount > 0 ? ` · ${checkCount} to check` : ''}
                {fixedCount > 0 ? ` · ${fixedCount} adjusted` : ''}
                {missingCount > 0 ? ` · ${missingCount} missing` : ''}
              </p>
            </div>
            <button
              type="button"
              className="link-button"
              onClick={onJumpToAllIssues}
            >
              View all ({story.issues.length})
            </button>
          </div>

          <ul className="top-issues-list">
            {story.topIssues.map((issue) => (
              <li key={issue.id} className="top-issue-row">
                <span className={`badge badge-${issue.severity}`}>
                  {SEVERITY_LABEL[issue.severity]}
                </span>
                <button
                  type="button"
                  className="top-issue-link"
                  onClick={() => onJumpToIssue(issue.id)}
                >
                  <span className="top-issue-title">{issue.title}</span>
                  {issue.filingIds.length > 0 && (
                    <span className="filing-chip">{issue.filingIds.join(', ')}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </header>
  );
}
