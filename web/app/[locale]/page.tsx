
"use client";
import { useState } from "react";
import { Link, useRouter } from "../../i18n/navigation";
import Illustration from "../components/Illustration";
import AuthShell from "../components/AuthShell";
import { useToast } from "../components/Toast";
import { api, ApiError } from "../lib/api";
import { useTranslations } from "next-intl";
import { useT } from "../../i18n/useT";
import PasswordInput from "../components/PasswordInput";

export default function Home() {
  const t = useTranslations("Login");
  const tr = useT();
  const router = useRouter();
  const { toast, show } = useToast();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [emailErr, setEmailErr] = useState("");

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!username.trim() || !password) {
      show(t("passwordRequired"));
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(username.trim())) { setEmailErr(tr("Please enter a valid email.")); return; }
    setEmailErr("");
    setLoading(true);
    try {
      const r = await api.login(username.trim(), password);
      if (r.user.role === "admin") { router.push("/admin"); return; }
      const c = await api.consent().catch(() => ({ has_active_consent: true }));
      if (!c.has_active_consent) { router.push("/consent"); return; }
      // completed profiles go straight to the discovery home; setup only when still a draft
      const prof = await api.getProfile().catch(() => null);
      router.push(prof?.status === "complete" ? "/home" : "/profile");
    } catch (e) {
      show(e instanceof ApiError ? e.message : "Could not sign in.");
      setLoading(false);
    }
  };

  return (
  <AuthShell>

    <section className="login-card card-rise">
        <div className="login-header">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="InternSetu" className="login-logo" />
          <Illustration name="welcome" className="login-hero" />
          <p className="welcome-text">{t("welcome")}</p>
          <h1>{t("heading")}</h1>
          <p className="subtitle">
  {t("subtitle")}
</p>
        </div>

        <form className="login-form" onSubmit={handleLogin} noValidate>
          <div className="form-field">
            <label htmlFor="username">{t("username")}</label>
            <input
              id="username"
              type="email"
              inputMode="email"
              placeholder={t("usernamePlaceholder")}
              autoComplete="username"
              className={emailErr ? "invalid" : ""}
              aria-invalid={!!emailErr}
              value={username}
              onChange={(e) => { setUsername(e.target.value); if (emailErr) setEmailErr(""); }}
            />
            {emailErr && <p className="field-error" role="alert">{emailErr}</p>}
          </div>

          <div className="form-field">
            <div className="password-label-row">
              <label htmlFor="password">{t("password")}</label>
              <Link href="/forgot-password" className="forgot-button">
  {t("forgotPassword")}
</Link>
            </div>

            <PasswordInput id="password" autoComplete="current-password" placeholder={t("passwordPlaceholder")} value={password} onChange={setPassword} />
          </div>

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? <span className="spinner" /> : t("login")}
          </button>
        </form>

        <div className="register-section">
          <span>{t("noAccount")}</span>
          <Link href="/register" className="register-button">
  {t("register")}
</Link>
        </div>

        <div className="login-footer">
          <span className="footer-dot"></span>
          {t("secureFooter")}
        </div>
        <p className="admin-entry"><Link href="/pmis-check">{tr("Can I apply to PMIS?")}</Link></p>
      </section>
      {toast}
    </AuthShell>
  );
}
