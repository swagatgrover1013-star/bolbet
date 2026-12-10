import Field from "./Field";

/* options can be ["a", "b"] or [{ value, label }] */
export default function SelectInput({ form, name, label, options, required, placeholder }) {
  const error = form.showError(name);
  const list = options.map(o => (typeof o === "string" ? { value: o, label: o } : o));
  return (
    <Field label={label} htmlFor={name} required={required} error={error}>
      <select id={name} name={name} className="input" value={form.values[name]}
              onChange={form.handleChange} onBlur={form.handleBlur} aria-invalid={!!error}>
        {placeholder && <option value="">{placeholder}</option>}
        {list.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Field>
  );
}
