import Field from "./Field";

/* Multi-select as pill buttons. The value is an array of the chosen options. */
export default function CheckboxGroup({ form, name, label, options, required }) {
  const selected = form.values[name];
  function toggle(option) {
    form.setFieldValue(name, selected.includes(option) ? selected.filter(o => o !== option) : [...selected, option]);
  }
  return (
    <Field label={label} required={required} error={form.showError(name)}>
      <div className="pill-group" role="group" aria-label={label}>
        {options.map(option => (
          <label key={option} className={"pill-check" + (selected.includes(option) ? " on" : "")}>
            <input type="checkbox" checked={selected.includes(option)} onChange={() => toggle(option)} />
            {option}
          </label>
        ))}
      </div>
    </Field>
  );
}
