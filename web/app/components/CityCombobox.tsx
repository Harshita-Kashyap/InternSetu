"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useT } from "../../i18n/useT";
import MicButton from "./MicButton";
import { MORE_CITIES, suggestCities } from "../lib/cities";

export default function CityCombobox({ id, label, options, value, onChange, placeholder }: {
  id: string; label: string; options: string[]; value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  const tr = useT();
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const pool = useMemo(() => {
    const seen = new Set(options.map((o) => o.toLowerCase()));
    return [...options, ...MORE_CITIES.filter((c) => !seen.has(c.toLowerCase()))];
  }, [options]);
  const list = useMemo(() => suggestCities(value, pool), [value, pool]);
  const exact = pool.some((c) => c.toLowerCase() === value.trim().toLowerCase());
  const typed = value.trim() && !exact ? value.trim() : "";
  const items = typed ? [...list, typed] : list;
  useEffect(() => {
    const h = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  const pick = (v: string) => { onChange(v); setOpen(false); setActive(-1); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, items.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter" && open && active >= 0) { e.preventDefault(); pick(items[active]); }
    else if (e.key === "Escape") setOpen(false);
  };
  return (
    <div className="profile-field city-combo" ref={box}>
      <label htmlFor={id}>{label}</label>
      <div className="voice-row">
        <input id={id} type="text" role="combobox" aria-expanded={open} aria-controls={uid} aria-autocomplete="list" autoComplete="off"
          aria-activedescendant={active >= 0 ? `${uid}-${active}` : undefined}
          value={value} placeholder={placeholder ?? tr("Type your city or town")}
          onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1); }} onFocus={() => setOpen(true)} onKeyDown={onKey} />
        <MicButton onText={(t) => { onChange(t); setOpen(true); }} />
      </div>
      {open && items.length > 0 && (
        <ul className="city-list" id={uid} role="listbox" aria-label={label}>
          {items.map((c, i) => (
            <li key={c + i} id={`${uid}-${i}`} role="option" aria-selected={i === active} className={i === active ? "on" : ""}
              onMouseDown={(e) => { e.preventDefault(); pick(c); }}>
              {typed && i === items.length - 1 ? `${tr("Use")} “${c}”` : c}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
