import Field from "./Field";

export default function TextArea({ form, name, label, required, maxLength, ...rest }) {
  const error = form.showError(name);
  return (
    <Field label={label} htmlFor={name} required={required} error={error}
           hint={maxLength ? form.values[name].length + " / " + maxLength : null}>
      <textarea id={name} name={name} className="input" value={form.values[name]} maxLength={maxLength}
                onChange={form.handleChange} onBlur={form.handleBlur} aria-invalid={!!error} {...rest} />
    </Field>
  );
}
