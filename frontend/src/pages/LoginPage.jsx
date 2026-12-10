import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Section from "../components/ui/Section";
import TextInput from "../components/form/TextInput";
import PasswordInput from "../components/form/PasswordInput";
import { errorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useForm } from "../hooks/useForm";
import { validateLogin } from "../utils/validators";
import { DEMO_LOGIN } from "../data/constants";

/* POST /api/auth/login -> bcrypt check -> new row in the sessions table */
export default function LoginPage() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState(null);

  const form = useForm({
    initialValues: { username: "", password: "" },
    validate: validateLogin,
    onSubmit: async v => {
      setServerError(null);
      try {
        const me = await login(v.username.trim().toLowerCase(), v.password);
        toast("Welcome back, @" + me.username);
        navigate("/bets");
      } catch (err) {
        setServerError(errorMessage(err));
      }
    }
  });

  if (user) {
    return (
      <Section title="You're logged in">
        <div className="card narrow">
          <p>Signed in as @{user.username}.</p>
          <div className="hero-buttons" style={{ justifyContent: "flex-start" }}>
            <Link to="/bets" className="btn">Go to the board</Link>
            <Link to="/profile" className="btn-outline">Profile</Link>
          </div>
        </div>
      </Section>
    );
  }

  return (
    <Section title="Log in" subtitle="Your clout is waiting.">
      <form className="form-card narrow" onSubmit={form.handleSubmit} noValidate>
        {serverError && <div className="server-error" role="alert">{serverError}</div>}
        <TextInput form={form} name="username" label="Username" required autoComplete="username" placeholder="meera" />
        <PasswordInput form={form} name="password" label="Password" required autoComplete="current-password" />
        <button type="submit" className="btn" style={{ width: "100%", padding: 14 }} disabled={form.submitting}>
          {form.submitting ? <><span className="spinner" /> Logging in</> : "Log in"}
        </button>
        <p className="field-hint" style={{ marginTop: 14 }}>
          New here? <Link to="/join" style={{ textDecoration: "underline" }}>Create an account</Link>
        </p>
        <p className="field-hint" style={{ marginTop: 6 }}>
          Demo account: <b>{DEMO_LOGIN.username}</b> / <b>{DEMO_LOGIN.password}</b>{" "}
          <button type="button" className="link-btn" style={{ marginTop: 0 }}
                  onClick={() => { form.setFieldValue("username", DEMO_LOGIN.username); form.setFieldValue("password", DEMO_LOGIN.password); }}>
            fill in
          </button>
        </p>
      </form>
    </Section>
  );
}
