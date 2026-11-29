"use client";

import OfflineBanner from "./OfflineBanner";
import LanguageSwitcher from "./LanguageSwitcher";
import { Link, usePathname, useRouter } from "../../i18n/navigation";
import ThemeToggle from "./ThemeToggle";
import { useT } from "../../i18n/useT";
import { endSession } from "../lib/store";
import { hasUnsaved, setUnsaved } from "../lib/unsaved";

const NAV = [
  { href: "/home", label: "Discover" },
  { href: "/recommendations", label: "Top matches" },
  { href: "/saved", label: "Saved" },
  { href: "/profile/edit", label: "Edit profile" },
  { href: "/account", label: "Account" },
];

export default function Header({ label = "Profile setup", setup = false }: { label?: string; setup?: boolean }) {
  const tr = useT();
  const router = useRouter();
  const path = usePathname() ?? "";
  const active = (h: string) => (h === "/profile/edit" ? /\/profile(\/|$)/.test(path) : path.endsWith(h));
  const leave = (e: React.MouseEvent) => {
    if (hasUnsaved() && !window.confirm(tr("You have unsaved changes. Leave without saving?"))) { e.preventDefault(); return false; }
    setUnsaved(false);
    return true;
  };
  return (
    <>
    <OfflineBanner />
    <header className={`profile-header${setup ? " profile-header--setup" : ""}`}>
      {setup ? (
        <div className="profile-brand setup-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="InternSetu" className="header-logo" />
        </div>
      ) : (
      <Link href="/home" className="profile-brand" aria-label="InternSetu home" onClick={leave}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="InternSetu" className="header-logo" />
      </Link>
      )}
      {!setup && <nav className="header-nav" aria-label={tr("Main")}>
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={active(n.href) ? "on" : ""} aria-current={active(n.href) ? "page" : undefined} onClick={leave}>
            {tr(n.label)}
          </Link>
        ))}
      </nav>}
      <div className="profile-header-right">
        <span className="header-label">{label}</span>
        <LanguageSwitcher />
        <ThemeToggle />
        <button type="button" className="logout-button" onClick={(e) => { if (!leave(e)) return; endSession(); router.push("/"); }}>
          {tr("Logout")}
        </button>
      </div>
    </header>
    </>
  );
}
