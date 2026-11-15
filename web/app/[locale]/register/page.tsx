"use client";

import { useEffect, useState } from "react";
import { Link, useRouter } from "../../../i18n/navigation";
import { useT } from "../../../i18n/useT";
import AuthShell from "../../components/AuthShell";
import Illustration from "../../components/Illustration";
import { useToast } from "../../components/Toast";
import { api, ApiError } from "../../lib/api";
import PasswordInput from "../../components/PasswordInput";

export default function RegisterPage() {
  const tr = useT();
  const router = useRouter();
  const { toast, show } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [agree, setAgree] = useState(false);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [errs, setErrs] = useState<Record<string, string>>({});

  const DRAFT = "internsetu_register_draft";
  useEffect(() => {
    try {
      const d = JSON.parse(sessionStorage.getItem(DRAFT) || "{}");
      if (d.name) setName(d.name);
      if (d.email) setEmail(d.email);
      if (d.agree) setAgree(true);
    } catch {}
  }, []);
  useEffect(() => {
    try { sessionStorage.setItem(DRAFT, JSON.stringify({ name, email, agree })); } catch {}
  }, [name, email, agree]);

  const strength = Math.min(
    4,
    (password.length >= 8 ? 1 : 0) +
      (/[A-Z]/.test(password) ? 1 : 0) +
      (/[0-9]/.test(password) ? 1 : 0) +
      (/[^A-Za-z0-9]/.test(password) ? 1 : 0)
  );
  const labels = [tr("Too short"), tr("Weak"), tr("Fair"), tr("Good"), tr("Strong")];

  const check = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = tr("Please enter your full name.");
    if (!/^\S+@\S+\.\S+$/.test(email)) e.email = tr("Please enter a valid email.");
    if (password.length < 8) e.pw = tr("Password must be at least 8 characters.");
    if (!agree) e.agree = tr("Please accept the privacy notice to continue.");
    setErrs(e);
    return Object.keys(e).length === 0;
  };

  const sendCode = async () => {
    if (!check()) return;
    setLoading(true);
    try {
      await api.requestRegisterCode(email.trim());
      setSent(true);
      show(tr("A code has been sent to your email."));
    } catch (err) {
      show(err instanceof ApiError ? err.message : tr("Could not create your account. Please try again."));
    }
    setLoading(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sent) return sendCode();
    if (!check()) return;
    if (!/^\d{6}$/.test(code.trim())) return setErrs({ code: tr("Please enter the 6-digit code.") });
    setLoading(true);
    try {
      await api.register({ full_name: name.trim(), email: email.trim(), password, code: code.trim(), consent: true });
      try { sessionStorage.removeItem(DRAFT); } catch {}
      router.push("/profile");
    } catch (err) {
      if (err instanceof ApiError) show(err.fieldMessage("password") || err.fieldMessage("email") || err.fieldMessage("full_name") || err.message);
      else show(tr("Could not create your account. Please try again."));
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <section className="login-card card-rise">
        <div className="login-header">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="InternSetu" className="login-logo" />
          <Illustration name="signup" className="login-hero" />
          <p className="welcome-text">{tr("Join InternSetu")}</p>
          <h1>{tr("Create your account")}</h1>
          <p className="subtitle">
            {tr("It takes under a minute. Then we'll set up your profile.")}
          </p>
        </div>

        <form className="login-form" onSubmit={submit} noValidate>
          <div className="form-field">
            <label htmlFor="name">{tr("Full name")}</label>
            <input id="name" className={errs.name ? "invalid" : ""} aria-invalid={!!errs.name} value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("Your full name")} />
            {errs.name && <p className="field-error" role="alert">{errs.name}</p>}
          </div>
          <div className="form-field">
            <label htmlFor="email">{tr("Email")}</label>
            <input id="email" type="email" className={errs.email ? "invalid" : ""} aria-invalid={!!errs.email} value={email} onChange={(e) => { setEmail(e.target.value); setSent(false); setCode(""); }} placeholder="you@example.com" />
            {errs.email && <p className="field-error" role="alert">{errs.email}</p>}
          </div>
          <div className="form-field">
            <label htmlFor="pw">{tr("Password")}</label>
            <PasswordInput id="pw" autoComplete="new-password" invalid={!!errs.pw} value={password} onChange={setPassword} placeholder={tr("Create a password")} />
            {errs.pw && <p className="field-error" role="alert">{errs.pw}</p>}
            <div className="strength">
              {[1, 2, 3, 4].map((n) => (
                <span key={n} className={strength >= n ? `on s${strength}` : ""} />
              ))}
              <small>{password ? labels[strength] : tr("Use 8+ characters, a number & a symbol")}</small>
            </div>
          </div>
          <label className="agree-row">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>{tr("I have read the ")}<Link href="/privacy" className="register-button">{tr("Privacy Policy")}</Link>{tr(" and consent to my information being used to find internships.")}</span>
          </label>
          {errs.agree && <p className="field-error" role="alert">{errs.agree}</p>}
          {sent && (
            <div className="form-field">
              <label htmlFor="rc">{tr("Enter the 6-digit code we emailed you")}</label>
              <input id="rc" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className={errs.code ? "invalid" : ""} placeholder="123456" />
              {errs.code && <p className="field-error" role="alert">{errs.code}</p>}
            </div>
          )}
          <button type="submit" className="login-button" disabled={loading}>
            {loading ? <span className="spinner" /> : sent ? tr("Create account") : tr("Send verification code")}
          </button>
          {sent && <button type="button" className="ghost-btn form-secondary" disabled={loading} onClick={sendCode}>{tr("Send a new code")}</button>}
        </form>

        <div className="register-section">
          <span>{tr("Already have an account?")}</span>
          <Link href="/" className="register-button">{tr("Login")}</Link>
        </div>
        <p className="admin-entry"><Link href="/pmis-check">{tr("Can I apply to PMIS?")}</Link></p>
      </section>
      {toast}
    </AuthShell>
  );
}
