"use client";
import { useTranslations } from "next-intl";

export function uiKey(s: string) {
  let x = s.replace(/:/g, " colon ");
  if (x.startsWith(" ")) x = "sp " + x;
  if (x.endsWith(" ")) x = x + " sp";
  return x.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "x";
}

export function useT() {
  const t = useTranslations("UI");
  return (s: string) => {
    const k = uiKey(s);
    return t.has(k) ? t(k) : s;
  };
}
