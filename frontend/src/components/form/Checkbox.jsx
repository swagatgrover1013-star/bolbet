import Field from "./Field";

export default function Checkbox({ form, name, label }) {
  return (
    <Field error={form.showError(name)}>
      <label className="check">
        <input type="checkbox" name={name} checked={form.values[name]} onChange={form.handleChange} onBlur={form.handleBlur} />
        <span>{label}</span>
      </label>
    </Field>
  );
}
