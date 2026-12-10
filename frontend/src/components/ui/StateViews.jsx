import Icon from "./Icon";

export function ErrorState({ message, onRetry, title = "That didn't work" }) {
  return (
    <div className="state-box error" role="alert">
      <h4>{title}</h4>
      <p>{message}</p>
      {onRetry && <button className="btn" onClick={onRetry}><Icon name="refresh" size={16} /> Try again</button>}
    </div>
  );
}

export function EmptyState({ title, children }) {
  return <div className="state-box"><h4>{title}</h4>{children}</div>;
}

export function Skeletons({ count = 6, height = 200 }) {
  return Array.from({ length: count }, (_, i) => <div key={i} className="skeleton" style={{ minHeight: height }} />);
}
