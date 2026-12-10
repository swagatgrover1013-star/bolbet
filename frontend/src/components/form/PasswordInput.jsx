import { useState } from "react";
import Field from "./Field";
import { passwordScore } from "../../utils/validators";

const COLOURS = ["var(--pink)", "var(--pink)", "var(--orange)", "var(--cyan)", "var(--lime)"];
const WORDS = ["Too weak", "Weak", "Okay", "Strong", "Very strong"];

export default function PasswordInput({ form, name, label, required, showMeter, ...rest }) {
  const [visible, setVisible] = useState(false);       // local state: only this input cares
  const error = form.showError(name);
  const score = passwordScore(form.values[name]);
  return (
    <Field label={label} htmlFor={name} required={required} error={error}
           hint={showMeter && form.values[name] ? "Strength: " + WORDS[score] : null}>
      <div className="input-row">
        <input id={name} name={name} type={visible ? "text" : "password"} className="input"
               value={form.values[name]} onChange={form.handleChange} onBlur={form.handleBlur}
               aria-invalid={!!error} style={{ paddingRight: 70 }} {...rest} />
        <button type="button" className="peek" onClick={() => setVisible(v => !v)}>{visible ? "Hide" : "Show"}</button>
      </div>
      {showMeter && (
        <div className="strength" aria-hidden="true">
          {[1, 2, 3, 4].map(i => <span key={i} style={{ background: i <= score ? COLOURS[score] : undefined }} />)}
        </div>
      )}
    </Field>
  );
}
