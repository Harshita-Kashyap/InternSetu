"use client";

import { useEffect, useState } from "react";
import { useT } from "../../../i18n/useT";
import { useRouter } from "../../../i18n/navigation";
import { useTranslations } from "next-intl";
import { eduMode } from "../../lib/eduMode";
import { STATUS_LEVELS, statusFromLevel, type Status } from "../../lib/completeness";
import Header from "../../components/Header";
import SelectOther from "../../components/SelectOther";
import Stepper from "../../components/Stepper";
import StepHero from "../../components/StepHero";
import { iconFor } from "../../lib/illustrations";
import { useToast } from "../../components/Toast";
import { loadProfileRemote, saveProfileRemote } from "../../lib/store";
import { useTax } from "../../lib/taxo";


export default function ProfilePage() {
  const tr = useT();
  const t = useTranslations("Profile");
  const { items: levelItems, names: levels } = useTax("education_level");
  const degrees = useTax("degree").names;
  const fields = useTax("field_of_study").names;
  const router = useRouter();
  const { toast, show } = useToast();
  const [education, setEducation] = useState("Undergraduate");
  const [degree, setDegree] = useState("");
  const [field, setField] = useState("");
  const [status, setStatus] = useState<Status | "">("");

  useEffect(() => {
    loadProfileRemote().then((p) => {
      if (p.education) setEducation(p.education);
      if (p.degree) setDegree(p.degree);
      if (p.field) setField(p.field);
      if (p.status) setStatus(p.status);
      else if (p.education) setStatus("college");   // returning user: do not ask again; school levels are corrected below
    });
  }, []);
  useEffect(() => {
    if (levels.length && !levels.includes(education)) setEducation(levels[0]);
  }, [levels, education]);

  const levelId = levelItems.find((i) => i.name === education)?.id;
  useEffect(() => { if (status === "college" && statusFromLevel(levelId) === "school") setStatus("school"); }, [status, levelId]);
  const allowedIds = status ? STATUS_LEVELS[status].ids : [];
  const shownLevels = status ? levelItems.filter((i) => allowedIds.includes(i.id)).map((i) => i.name) : levels;
  const pickStatus = (st: Status) => {
    setStatus(st);
    const ok = STATUS_LEVELS[st].ids;
    if (!ok.includes(levelId ?? "")) { const pick = levelItems.find((i) => i.id === STATUS_LEVELS[st].pick); if (pick) setEducation(pick.name); }
  };
  const mode = eduMode(levelId);
  const asked = [mode.degree && degree, mode.field && field].filter((v) => v !== false);
  const filled = asked.filter((v) => String(v).trim()).length;
  const total = Math.max(asked.length, 1);

  const next = async () => {
    if (mode.degreeRequired && !degree.trim()) { show(tr("Please select your degree or qualification.")); return; }
    if (mode.fieldRequired && !field.trim()) { show(tr("Please select your field of study.")); return; }
    try {
      await saveProfileRemote({ education, degree: mode.degree ? degree.trim() : "", field: mode.field ? field.trim() : "", status: status || undefined });
      router.push("/profile/skills");
    } catch (e) {
      show(e instanceof Error ? e.message : tr("Could not save. Please try again."));
    }
  };

  return (
    <main className="profile-page">
      <Header />
      <section className="profile-container">
        <div className="profile-card card-rise">
          <StepHero art="education" eyebrow={t("eyebrow")} title={t("heading")} text={t("description")} />

          <Stepper current={1} />

          <div className="completion">
            <div className="completion-bar"><span style={{ width: `${(filled / total) * 100}%` }} /></div>
            <small>{filled}/{total} {tr("details added")}</small>
          </div>

          <div className="profile-form stagger">
            <div className="profile-field">
              <span id="who-label" className="field-label">{tr("Which of these describes you?")}</span>
              <div className="who-grid" role="radiogroup" aria-labelledby="who-label">
                {([["school", "🎒", tr("I'm in school"), tr("Class 10 or 12")], ["college", "🎓", tr("I'm in college or training"), tr("ITI, Diploma or degree")], ["graduate", "💼", tr("I've finished studying"), tr("Looking for work or an internship")]] as [Status, string, string, string][]).map(([k, icon, title, sub]) => (
                  <button key={k} type="button" role="radio" aria-checked={status === k} className={`who-card ${status === k ? "selected" : ""}`} onClick={() => pickStatus(k)}>
                    <span aria-hidden="true">{icon}</span><strong>{title}</strong><small>{sub}</small>
                  </button>
                ))}
              </div>
            </div>
            {status && (<>
            <div className="profile-field">
              <span id="edu-label" className="field-label">{t("educationLevel")}</span>
              <div className="icon-grid" role="radiogroup" aria-labelledby="edu-label">
                {shownLevels.map((level) => (
                  <button key={level} type="button" role="radio" aria-checked={education === level} className={`icon-tile ${education === level ? "selected" : ""}`} onClick={() => setEducation(level)}>
                    <span className="icon-emoji" aria-hidden="true">{iconFor(level)}</span>
                    <strong>{level}</strong>
                  </button>
                ))}
              </div>
            </div>

            {mode.degree && <SelectOther id="degree" label={t("degree")} options={degrees} value={degree} onChange={setDegree} placeholder={t("degreePlaceholder")} />}
            {mode.field && <SelectOther id="field" label={mode.school ? tr("Stream or Subjects") : tr("Field of Study")} options={fields} value={field} onChange={setField} placeholder={mode.school ? tr("e.g. Science, Commerce, Arts") : tr("e.g. Computer Science")} />}

            </>)}

            <button type="button" className="profile-continue" disabled={!status} onClick={next}>
              {tr("Continue")} <span>→</span>
            </button>
          </div>
        </div>
      </section>
      {toast}
    </main>
  );
}
