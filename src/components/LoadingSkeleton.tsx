interface LoadingSkeletonProps {
  variant: 'chart' | 'table' | 'issues' | 'page';
  label?: string;
}

export function LoadingSkeleton({ variant, label = 'Loading...' }: LoadingSkeletonProps) {
  if (variant === 'page') {
    return (
      <div className="loading-scene-card" role="status" aria-live="polite">
        <div className="loading-spinner" aria-hidden="true" />
        <p className="loading-title">{label}</p>
        <div className="loading-steps" aria-hidden="true">
          <span className="loading-step active">Reading filings</span>
          <span className="loading-step">Checking dates &amp; units</span>
          <span className="loading-step">Building story</span>
        </div>
        <div className="skeleton-stack" aria-hidden="true">
          <div className="skeleton-bar skeleton-wide" />
          <div className="skeleton-bar skeleton-mid" />
          <div className="skeleton-bar skeleton-short" />
        </div>
      </div>
    );
  }

  if (variant === 'chart') {
    return (
      <div className="skeleton-chart-box" role="status" aria-label={label}>
        <div className="skeleton-bars" aria-hidden="true">
          {[32, 54, 72, 60, 28, 84, 68, 95].map((h, idx) => (
            <div
              key={idx}
              className="skeleton-chart-bar"
              style={{ '--h': `${h}%`, '--i': idx } as React.CSSProperties}
            />
          ))}
        </div>
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div className="skeleton-table-box" role="status" aria-label={label}>
        {[0, 1, 2, 3, 4].map((row) => (
          <div
            key={row}
            className="skeleton-row"
            style={{ '--i': row } as React.CSSProperties}
            aria-hidden="true"
          >
            <span className="skeleton-cell sk-sm" />
            <span className="skeleton-cell sk-md" />
            <span className="skeleton-cell sk-md" />
            <span className="skeleton-cell sk-lg" />
          </div>
        ))}
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  return (
    <div className="skeleton-issues-box" role="status" aria-label={label}>
      {[0, 1, 2].map((card) => (
        <div
          key={card}
          className="skeleton-issue-card"
          style={{ '--i': card } as React.CSSProperties}
          aria-hidden="true"
        >
          <div className="skeleton-bar skeleton-short" />
          <div className="skeleton-bar skeleton-mid" />
          <div className="skeleton-bar skeleton-wide" />
        </div>
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}
