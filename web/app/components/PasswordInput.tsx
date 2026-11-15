"use client";
import { useState } from "react";
import { useT } from "../../i18n/useT";

type Props = {
  id: string; value: string; onChange: (v: string) => void;
  autoComplete: "current-password" | "new-password";
  placeholder?: string; invalid?: boolean; describedBy?: string;
};

/** Password field with a working Show / Hide button. The button keeps focus handling simple for keyboard and touch. */
export default function PasswordInput({ id, value, onChange, autoComplete, placeholder, invalid, describedBy }: Props) {
  const tr = useT();
  const [show, setShow] = useState(false);
  return (
    <div className="password-wrapper">
      <input id={id} type={show ? "text" : "password"} autoComplete={autoComplete} placeholder={placeholder} value={value}
        className={invalid ? "invalid" : ""} aria-invalid={invalid || undefined} aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value)} />
      <button type="button" className="show-password" aria-pressed={show} aria-controls={id}
        aria-label={show ? tr("Hide password") : tr("Show password")}
        onMouseDown={(e) => e.preventDefault()} onClick={() => setShow((v) => !v)}>
        {show ? tr("Hide") : tr("Show")}
      </button>
    </div>
  );
}
