import Field from "./Field";

/* Takes the `form` object from useForm, so a new field is one line:
   <TextInput form={form} name="email" label="Email" /> */
export default function TextInput({ form, name, label, hint, hintOk, required, counter, type = "text", error, ...rest }) {
  const shownError = error || form.showError(name);
  const length = String(form.values[name] || "").length;
  const finalHint = hint || (counter && rest.maxLength ? length + " / " + rest.maxLength : null);
  return (
    <Field label={label} htmlFor={name} required={required} error={shownError} hint={finalHint} hintOk={hintOk}>
      <input id={name} name={name} type={type} className="input" value={form.values[name]}
             onChange={form.handleChange} onBlur={form.handleBlur} aria-invalid={!!shownError} {...rest} />
    </Field>
  );
}
