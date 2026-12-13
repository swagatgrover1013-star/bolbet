import { memo, useState } from "react";

const defaultFormat = n => Number(n).toLocaleString();

/*
 * Horizontal bar chart for ONE series (so one colour and no legend).
 * - Bars are sorted by the caller and share one scale (the largest value = full width).
 * - Hover or keyboard-focus a row to see a tooltip with its share of the total.
 * - "Table" switches to a plain table with the same numbers (screen readers,
 *   colour-blind users, copying the data).
 */
function BarChart({ title, data, formatValue = defaultFormat, loading = false, emptyText = "No data yet." }) {
  const [view, setView] = useState("chart");
  const max = data.reduce((m, d) => Math.max(m, d.value), 0);
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const share = value => (total ? Math.round(value / total * 100) : 0);

  let body;
  if (loading) {
    body = <div className="chart-loading" role="status">Loading…</div>;
  } else if (data.length === 0) {
    body = <p className="chart-empty">{emptyText}</p>;
  } else if (view === "table") {
    body = (
      <table className="data-table compact">
        <thead><tr><th scope="col">Name</th><th scope="col" className="num">Value</th><th scope="col" className="num">Share</th></tr></thead>
        <tbody>
          {data.map(d => (
            <tr key={d.label}><td>{d.label}</td><td className="num">{formatValue(d.value)}</td><td className="num">{share(d.value)}%</td></tr>
          ))}
        </tbody>
      </table>
    );
  } else {
    body = (
      <ul className="bars" aria-label={title}>
        {data.map(d => (
          <li key={d.label} className="bar-row" tabIndex={0} aria-label={d.label + ": " + formatValue(d.value)}>
            <span className="bar-label">{d.label}</span>
            <span className="bar-track">
              <span className="bar-fill" data-testid="bar-fill" style={{ width: (max ? d.value / max * 100 : 0) + "%" }} />
            </span>
            <span className="bar-value">{formatValue(d.value)}</span>
            <span className="bar-tip" role="tooltip">{d.label}: {formatValue(d.value)} ({share(d.value)}% of total)</span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <figure className="chart-card">
      <figcaption className="chart-head">
        <h3>{title}</h3>
        {!loading && data.length > 0 && (
          <button type="button" className="btn-outline btn-sm" aria-pressed={view === "table"}
                  onClick={() => setView(v => (v === "chart" ? "table" : "chart"))}>
            {view === "chart" ? "Table" : "Chart"}
          </button>
        )}
      </figcaption>
      {body}
    </figure>
  );
}

export default memo(BarChart);
