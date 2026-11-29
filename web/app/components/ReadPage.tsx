"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { useT } from "../../i18n/useT";

const VOICE: Record<string, string> = { en: "en-IN", hi: "hi-IN", mr: "mr-IN", bn: "bn-IN" };

export default function ReadPage() {
  const tr = useT();
  const locale = useLocale();
  const [ok, setOk] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => { setOk(typeof window !== "undefined" && "speechSynthesis" in window); return () => { try { window.speechSynthesis?.cancel(); } catch {} }; }, []);
  if (!ok) return null;
  const toggle = () => {
    const synth = window.speechSynthesis;
    if (speaking) { synth.cancel(); setSpeaking(false); return; }
    const root = (document.querySelector("main") || document.querySelector(".login-card") || document.body) as HTMLElement;
    const text = (root.innerText || root.textContent || "").replace(/\s+/g, " ").trim().slice(0, 2500);
    if (!text) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = VOICE[locale] || "en-IN";
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    synth.cancel();
    setSpeaking(true);
    synth.speak(u);
  };
  return (
    <button type="button" className="read-page-btn" onClick={toggle} aria-pressed={speaking}>
      {speaking ? <><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg><span>{tr("Stop reading")}</span></> : <><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg><span>{tr("Read this page")}</span></>}
    </button>
  );
}
