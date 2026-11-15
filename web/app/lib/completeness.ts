import { eduMode } from "./eduMode";
import type { Profile } from "./store";

export type NextStep = "education" | "skills" | "preferences" | "edit";
export type Item = { key: string; label: string; done: boolean; step: NextStep; optional?: boolean };

/** Which parts of the profile are filled in. Only required items count toward the percentage. */
export function completeness(p: Profile, levelId: string | undefined, tr: (s: string) => string) {
  const m = eduMode(levelId);
  const items: Item[] = [
    { key: "education", label: tr("Education level"), done: !!p.education, step: "education" },
    { key: "details", label: m.school ? tr("Stream or subjects") : tr("Degree and field of study"), done: (!m.degreeRequired || !!p.degree?.trim()) && (!m.fieldRequired || !!p.field?.trim()) && (!!p.education), step: "education" },
    { key: "skills", label: tr("Skills"), done: !!p.skills?.length, step: "skills" },
    { key: "location", label: tr("City where you live"), done: !!p.location?.trim(), step: "preferences" },
    { key: "domains", label: tr("Areas you would like to explore"), done: !!p.domains?.length, step: "preferences", optional: true },
  ];
  const req = items.filter((i) => !i.optional);
  const percent = Math.round((req.filter((i) => i.done).length / req.length) * 100);
  const next = req.find((i) => !i.done) ?? items.find((i) => !i.done);
  return { items, percent, next };
}

export type Status = "school" | "college" | "graduate";
/** Which starter answer a saved education level implies, so returning users are not asked again. */
export function statusFromLevel(levelId?: string): Status | undefined {
  if (!levelId) return undefined;
  return levelId === "EDU-10" || levelId === "EDU-12" ? "school" : undefined;
}
/** Education level ids to offer for each starter answer, and the one to preselect. */
export const STATUS_LEVELS: Record<Status, { ids: string[]; pick: string }> = {
  school: { ids: ["EDU-10", "EDU-12"], pick: "EDU-12" },
  college: { ids: ["EDU-ITI", "EDU-DIPLOMA", "EDU-UG", "EDU-PG", "EDU-DOCTORATE"], pick: "EDU-UG" },
  graduate: { ids: ["EDU-10", "EDU-12", "EDU-ITI", "EDU-DIPLOMA", "EDU-UG", "EDU-PG", "EDU-DOCTORATE"], pick: "EDU-UG" },
};
