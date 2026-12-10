import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Section from "../components/ui/Section";
import Field from "../components/form/Field";
import TextInput from "../components/form/TextInput";
import SelectInput from "../components/form/SelectInput";
import PasswordInput from "../components/form/PasswordInput";
import Checkbox from "../components/form/Checkbox";
import CheckboxGroup from "../components/form/CheckboxGroup";
import { metaApi } from "../api/metaApi";
import { errorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useSettings } from "../context/SettingsContext";
import { useForm } from "../hooks/useForm";
import { useAsync } from "../hooks/useAsync";
import { useUsernameCheck } from "../hooks/useUsernameCheck";
import { validateJoin } from "../utils/validators";
import { AVATAR_SEEDS, CATEGORIES, YEARS, YEAR_LABEL } from "../data/constants";
import { avatarUrl } from "../utils/format";

const JOIN_DEFAULTS = {
  fullName: "", username: "", email: "", phone: "", collegeId: "", year: "",
  password: "", confirm: "", interests: [], avatar: AVATAR_SEEDS[0], terms: false
};

/* Registration: POST /api/auth/register -> CALL sp_register_user(...) (one transaction) */
export default function JoinPage() {
  const { user, register, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { play } = useSettings();
  const [serverError, setServerError] = useState(null);

  // Colleges come from the colleges table
  const colleges = useAsync();
  const { run: loadColleges } = colleges;
  useEffect(() => { loadColleges(() => metaApi.colleges().then(r => r.data)); }, [loadColleges]);
  const collegeOptions = (colleges.data || []).map(c => ({ value: String(c.id), label: c.name }));

  const form = useForm({
    initialValues: JOIN_DEFAULTS,
    validate: validateJoin,
    onSubmit: async v => {
      if (usernameStatus === "taken") { toast("That username is taken", "error"); return; }
      if (usernameStatus === "checking") { toast("Still checking that username…", "info"); return; }
      setServerError(null);
      try {
        // The password is sent once over the API and stored only as a bcrypt hash.
        await register({
          fullName: v.fullName.trim(), username: v.username, email: v.email.trim(), phone: v.phone.trim(),
          password: v.password, collegeId: Number(v.collegeId), year: Number(v.year),
          interests: v.interests, avatar: v.avatar
        });
        toast("Welcome aboard, +100 clout");
        play(880);
        navigate("/profile");
      } catch (err) {
        setServerError(errorMessage(err));
      }
    }
  });

  const formatError = form.errors.username;
  const usernameStatus = useUsernameCheck(form.values.username, !formatError);
  const usernameError = form.showError("username") || (usernameStatus === "taken" ? "Someone already has that one." : null);
  const usernameHint = {
    checking: "Checking if it's free…", available: "Nice, that one's free.",
    unknown: "Couldn't check right now. You can still continue."
  }[usernameStatus];

  if (user) {
    return (
      <Section title="You're already in">
        <div className="card" style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
          <img src={avatarUrl(user.avatar)} alt="" style={{ width: 64, height: 64, borderRadius: "50%" }} />
          <div style={{ flex: 1 }}><h4>{user.fullName}</h4><p>Signed in as @{user.username}</p></div>
          <Link to="/profile" className="btn">Go to profile</Link>
          <button className="btn-outline" onClick={async () => { await logout(); toast("Logged out", "info"); }}>Log out</button>
        </div>
      </Section>
    );
  }

  const v = form.values;
  const collegeName = (collegeOptions.find(c => c.value === v.collegeId) || {}).label;
  return (
    <Section title="Join Bolbet" subtitle="Ten fields between you and 100 free clout.">
      <div className="two-col">
        {/* Live preview: shows the form values as you type */}
        <div className="form-card sticky" style={{ textAlign: "center" }}>
          <img src={avatarUrl(v.avatar)} alt="" style={{ width: 96, height: 96, borderRadius: "50%", border: "3px solid var(--lime)" }} />
          <h3 style={{ marginTop: 12 }}>{v.fullName.trim() || "Your name"}</h3>
          <p className="field-hint" style={{ fontFamily: "Space Mono" }}>@{v.username || "username"}</p>
          <p className="field-hint">{[collegeName, YEAR_LABEL[v.year]].filter(Boolean).join(", ") || "College, year"}</p>
          <div className="tag-row" style={{ justifyContent: "center", marginTop: 12 }}>
            {v.interests.map(i => <span className="tag" key={i}>{i}</span>)}
          </div>
          <div className="card" style={{ marginTop: 20, textAlign: "left" }}>
            <h4>What you get</h4>
            <p>+100 welcome clout, your name on the leaderboard, a profile with your GitHub, and posts under your own handle.</p>
          </div>
          <p className="field-hint" style={{ marginTop: 14 }}>Already have an account? <Link to="/login" style={{ textDecoration: "underline" }}>Log in</Link></p>
        </div>

        <form className="form-card" onSubmit={form.handleSubmit} noValidate>
          {serverError && <div className="server-error" role="alert">{serverError}</div>}

          <Field label="Pick an avatar">
            <div className="avatar-pick">
              {AVATAR_SEEDS.map(seed => (
                <button type="button" key={seed} className={v.avatar === seed ? "on" : ""} aria-label={"Avatar " + seed}
                        aria-pressed={v.avatar === seed} onClick={() => form.setFieldValue("avatar", seed)}>
                  <img src={avatarUrl(seed)} alt="" />
                </button>
              ))}
            </div>
          </Field>

          <div className="form-grid">
            <TextInput form={form} name="fullName" label="Full name" required autoComplete="name" placeholder="Rajesh Kumar" />
            <TextInput form={form} name="username" label="Username" required autoComplete="username" placeholder="chaos_king"
                       error={usernameError} hint={usernameHint} hintOk={usernameStatus === "available"}
                       onChange={e => form.setFieldValue("username", e.target.value.toLowerCase().replace(/\s/g, ""))} />
            <TextInput form={form} name="email" label="Email" type="email" required autoComplete="email" placeholder="you@college.edu" />
            <TextInput form={form} name="phone" label="Phone (optional)" type="tel" inputMode="numeric" maxLength={10}
                       autoComplete="tel-national" placeholder="9876543210" />
            <SelectInput form={form} name="collegeId" label="College" required
                         placeholder={colleges.status === "loading" ? "Loading…" : "Choose one"} options={collegeOptions} />
            <SelectInput form={form} name="year" label="Year" required placeholder="Choose one" options={YEARS} />
            <PasswordInput form={form} name="password" label="Password" required showMeter autoComplete="new-password" />
            <PasswordInput form={form} name="confirm" label="Confirm password" required autoComplete="new-password" />
            <div className="span-2">
              <CheckboxGroup form={form} name="interests" label="Your vibes" required options={CATEGORIES.slice(1)} />
              <Checkbox form={form} name="terms" label="I promise this is just for fun and no real money is involved." />
            </div>
          </div>

          <button type="submit" className="btn" style={{ width: "100%", padding: 14 }} disabled={form.submitting}>
            {form.submitting ? <><span className="spinner" /> Creating your account</> : "Create account"}
          </button>
          {!form.isValid && (
            <p className="field-hint" style={{ textAlign: "center", marginTop: 10 }}>
              {Object.keys(form.errors).length} field{Object.keys(form.errors).length === 1 ? "" : "s"} still need attention.
            </p>
          )}
        </form>
      </div>
    </Section>
  );
}
