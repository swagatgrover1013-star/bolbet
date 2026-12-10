/* Label + input slot + error or hint. Every form input below wraps itself in this. */
export default function Field({ label, htmlFor, required, error, hint, hintOk, children }) {
  return (
    <div className={"field" + (error ? " has-error" : "")}>
      {label && <label htmlFor={htmlFor}>{label}{required && <span className="req">*</span>}</label>}
      {children}
      {error
        ? <p className="field-error" role="alert">{error}</p>
        : hint ? <p className={"field-hint" + (hintOk ? " ok" : "")}>{hint}</p> : null}
    </div>
  );
}
