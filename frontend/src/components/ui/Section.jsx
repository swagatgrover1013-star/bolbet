export default function Section({ title, subtitle, action, children }) {
  return (
    <section className="section">
      <div className="wrap">
        <div className="section-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p className="subtitle">{subtitle}</p>}
          </div>
          {action}
        </div>
        {children}
      </div>
    </section>
  );
}
