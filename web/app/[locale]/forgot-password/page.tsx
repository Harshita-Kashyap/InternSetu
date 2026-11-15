"use client";

import { useState } from "react";
import Illustration from "../../components/Illustration";
import { useT } from "../../../i18n/useT";
import { Link } from "../../../i18n/navigation";
import AuthShell from "../../components/AuthShell";
import { api, ApiError } from "../../lib/api";
import { useToast } from "../../components/Toast";
import PasswordInput from "../../components/PasswordInput";

export default function ForgotPasswordPage() {
  const tr = useT();
  const { toast, show } = useToast();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [code, setCode] = useState("");
  const [pw, setPw] = useState("");
  const [done, setDone] = useState(false);
  const [errs, setErrs] = useState<{ email?: string; code?: string; pw?: string }>({});

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErrs({ email: tr("Please enter a valid email.") });
    setErrs({});
    setSending(true);
    await api.forgotPassword(email.trim()).catch(() => {});
    setSending(false);
    setSent(true);
  };

  const resend = async () => {
    setSending(true);
    await api.forgotPassword(email.trim()).catch(() => {});
    setSending(false);
    show(tr("If an account exists for that email, a code has been sent."));
  };

  const reset = async (e: React.FormEvent) => {
    e.preventDefault();
    const e2: { code?: string; pw?: string } = {};
    if (!/^\d{6}$/.test(code.trim())) e2.code = tr("Please enter the 6-digit code.");
    if (pw.length < 8) e2.pw = tr("Password must be at least 8 characters.");
    else if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) e2.pw = tr("Password must contain at least one letter and one number.");
    setErrs(e2);
    if (e2.code || e2.pw) return;
    setSending(true);
    try {
      await api.resetPassword(email.trim(), code.trim(), pw);
      setDone(true);
    } catch (err) {
      if (err instanceof ApiError) {
        const pm = err.fieldMessage("new_password") || err.fieldMessage("password");
        const cm = err.fieldMessage("code");
        if (pm || cm) setErrs({ pw: pm || undefined, code: cm || undefined });
        else if (err.code === "invalid_code" || /code/i.test(err.message)) setErrs({ code: err.message });
        else show(err.message);
      } else show(tr("Something went wrong."));
    }
    setSending(false);
  };

  return (
    <AuthShell>
      <section className="login-card card-rise">
        <div className="login-header">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="InternSetu" className="login-logo" />
          <Illustration name="lock" className="login-hero" />
          <h1>{tr("Reset your password")}</h1>
          <p className="subtitle">
            {sent && !done ? tr("Enter the 6-digit code from your email and choose a new password.") : tr("Enter your email and we'll send you a 6-digit code.")}
          </p>
        </div>

        {done ? (
          <div className="sent-box">
            <div className="check-draw">
              <svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" /><path d="M14 27l8 8 16-17" /></svg>
            </div>
            <p>{tr("Password changed. You can log in now.")}</p>
          </div>
        ) : sent ? (
          <form className="login-form" onSubmit={reset} noValidate>
            <div className="form-field">
              <label htmlFor="fc">{tr("6-digit code")}</label>
              <input id="fc" aria-invalid={!!errs.code} aria-describedby={errs.code ? "fc-err" : undefined} className={errs.code ? "invalid" : ""} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="123456" />
              {errs.code && <p className="field-error" id="fc-err" role="alert">{errs.code}</p>}
            </div>
            <div className="form-field">
              <label htmlFor="fp">{tr("New password")}</label>
              <PasswordInput id="fp" autoComplete="new-password" invalid={!!errs.pw} describedBy={errs.pw ? "fp-err" : undefined} value={pw} onChange={setPw} />
              {errs.pw && <p className="field-error" id="fp-err" role="alert">{errs.pw}</p>}
            </div>
            <button type="submit" className="login-button" disabled={sending}>{sending ? tr("Loading…") : tr("Change password")}</button>
            <button type="button" className="ghost-btn form-secondary" disabled={sending} onClick={resend}>{tr("Send a new code")}</button>
          </form>
        ) : (
          <form className="login-form" onSubmit={submit} noValidate>
            <div className="form-field">
              <label htmlFor="fe">{tr("Email")}</label>
              <input id="fe" type="email" aria-invalid={!!errs.email} className={errs.email ? "invalid" : ""} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <button type="submit" className="login-button" disabled={sending}>{sending ? tr("Sending…") : tr("Send code")}</button>
          </form>
        )}

        <div className="register-section">
          <Link href="/" className="register-button">{tr("← Back to login")}</Link>
        </div>
      </section>
      {toast}
    </AuthShell>
  );
}
