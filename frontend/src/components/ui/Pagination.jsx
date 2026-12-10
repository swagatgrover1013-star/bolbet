export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const end = Math.min(totalPages, start + 4);
  const pages = [];
  for (let p = start; p <= end; p++) pages.push(p);

  return (
    <nav className="pagination" aria-label="Pagination">
      <button className="page-btn" disabled={page === 1} onClick={() => onChange(page - 1)} aria-label="Previous page">‹</button>
      {start > 1 && <button className="page-btn" onClick={() => onChange(1)}>1</button>}
      {start > 2 && <span className="dots">…</span>}
      {pages.map(p => (
        <button key={p} className={"page-btn" + (p === page ? " active" : "")} aria-current={p === page ? "page" : undefined}
                onClick={() => onChange(p)}>{p}</button>
      ))}
      {end < totalPages - 1 && <span className="dots">…</span>}
      {end < totalPages && <button className="page-btn" onClick={() => onChange(totalPages)}>{totalPages}</button>}
      <button className="page-btn" disabled={page === totalPages} onClick={() => onChange(page + 1)} aria-label="Next page">›</button>
    </nav>
  );
}
