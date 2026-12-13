import { memo } from "react";
import Icon from "../ui/Icon";

/* One headline number. The accent colour only marks the card; the text
   always uses the normal text colours so it stays readable. */
function StatCard({ label, value, hint, icon, tone = "purple", loading = false }) {
  return (
    <div className={"stat-card tone-" + tone}>
      <div className="stat-label">
        {icon && <Icon name={icon} size={16} />}
        <span>{label}</span>
      </div>
      <div className="stat-value" aria-busy={loading || undefined}>
        {loading ? <span className="stat-skeleton" aria-label="Loading" /> : value}
      </div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  );
}

export default memo(StatCard);
