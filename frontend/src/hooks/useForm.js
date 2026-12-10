import { useMemo, useState } from "react";

/* A small form library: values, errors, touched fields and submit handling.
   `validate` is a plain function that returns { fieldName: "error message" }. */
export function useForm({ initialValues, validate, onSubmit }) {
  const [values, setValues] = useState(initialValues);
  const [touched, setTouched] = useState({});
  const [submitCount, setSubmitCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const errors = useMemo(() => validate(values), [values, validate]);
  const isValid = Object.keys(errors).length === 0;

  // Only show an error once the field was left (blur) or the user tried to submit.
  function showError(name) {
    return touched[name] || submitCount > 0 ? errors[name] : undefined;
  }
  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setValues(v => ({ ...v, [name]: type === "checkbox" ? checked : value }));
  }
  function handleBlur(e) {
    const name = e.target.name;
    setTouched(t => ({ ...t, [name]: true }));
  }
  function setFieldValue(name, value) {
    setValues(v => ({ ...v, [name]: value }));
    setTouched(t => ({ ...t, [name]: true }));
  }
  async function handleSubmit(e) {
    if (e) e.preventDefault();
    setSubmitCount(c => c + 1);
    if (!isValid || submitting) return;
    setSubmitting(true);
    try { await onSubmit(values); }
    finally { setSubmitting(false); }
  }
  function reset(next) {
    setValues(next || initialValues);
    setTouched({});
    setSubmitCount(0);
  }

  return { values, errors, isValid, submitting, showError, handleChange, handleBlur, handleSubmit, setFieldValue, reset };
}
