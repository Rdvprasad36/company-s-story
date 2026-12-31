interface EmptyStateProps {
  message: string;
  onReset: () => void;
}

export function EmptyState({ message, onReset }: EmptyStateProps) {
  return (
    <div className="empty-state" role="status">
      <h2>Nothing to display yet</h2>
      <p>{message}</p>
      <button type="button" className="primary-btn" onClick={onReset}>
        Load sample company
      </button>
    </div>
  );
}
