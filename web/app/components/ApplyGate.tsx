"use client";
import { useEffect, useRef, useState } from "react";
import { useT } from "../../i18n/useT";

/** Apply button: before leaving for the official PMIS portal the person confirms a short self-declaration. Nothing is stored. */
export default function ApplyGate({ href, className = "apply-btn linklike", label }: { href: string; className?: string; label?: string }) {
  const tr = useT();
  const [open, setOpen] = useState(false);
  const [ok, setOk] = useState(false);
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!open) return;
    first.current?.focus();
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  const go = () => { window.open(href, "_blank", "noopener,noreferrer"); setOpen(false); setOk(false); };
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>{label ?? tr("Apply on PMIS")}</button>
      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <div className="modal apply-gate" role="dialog" aria-modal="true" aria-labelledby="ag-t" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" aria-label={tr("Close")} onClick={() => setOpen(false)}>×</button>
            <h2 id="ag-t">{tr("Before you apply")}</h2>
            <p>{tr("InternSetu suggests internships that may suit you. It does not decide, and does not guarantee, that you are eligible. The official PMIS portal makes the final decision.")}</p>
            <label className="agree-row">
              <input ref={first} type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
              <span>{tr("I understand that I must check the official PMIS eligibility rules myself before applying.")}</span>
            </label>
            <div className="apply-gate-actions">
              <button type="button" className="ghost-btn" onClick={() => setOpen(false)}>{tr("Cancel")}</button>
              <button type="button" className="login-button" disabled={!ok} onClick={go}>{tr("Continue to official PMIS portal")}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
