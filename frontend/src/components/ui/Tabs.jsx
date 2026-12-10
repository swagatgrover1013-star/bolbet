export default function Tabs({ tabs, active, onChange }) {
  return (
    <div className="chips" role="tablist">
      {tabs.map(tab => (
        <button key={tab.id} type="button" role="tab" aria-selected={active === tab.id}
                className={"chip" + (active === tab.id ? " active" : "")} onClick={() => onChange(tab.id)}>
          {tab.label}
          {tab.count != null && <span className="count-badge">{tab.count}</span>}
        </button>
      ))}
    </div>
  );
}
