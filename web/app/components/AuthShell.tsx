"use client";
import LanguageSwitcher from "./LanguageSwitcher";
import ThemeToggle from "./ThemeToggle";
import { useT } from "../../i18n/useT";

export default function AuthShell({ children, visual = true, scroll = false }: { children: React.ReactNode; visual?: boolean; scroll?: boolean }) {
  const tr = useT();
  return (
    <main className={`auth-shell${visual ? "" : " auth-shell--plain"}${scroll ? " auth-shell--scroll" : ""}`}>
      {visual && <aside className="auth-visual" aria-hidden="true"><span className="av-ring r1" /><span className="av-ring r2" /><span className="av-dots" />
        <div className="av-copy">
          <div className="av-brand">InternSetu</div>
          <h2>{tr("Find internships you are eligible for.")}</h2>
          <ul>
            <li><b className="av-dot" />{tr("Clear eligibility, kept apart from match score")}</li>
            <li><b className="av-dot" />{tr("Matches explained in plain words")}</li>
            <li><b className="av-dot" />{tr("Apply on the official PMIS portal")}</li>
          </ul>
          <p className="av-note">{tr("Free to use. We never store your Aadhaar.")}</p>
        </div>
      </aside>}
      <section className="auth-main">
        <div className="auth-tools"><ThemeToggle /><LanguageSwitcher /></div>
        {children}
      </section>
    </main>
  );
}
