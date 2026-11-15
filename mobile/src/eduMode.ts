/** What the education step should ask, based on the education level the person chose. */
export type EduMode = { degree: boolean; field: boolean; degreeRequired: boolean; fieldRequired: boolean; school: boolean };

export function eduMode(levelId?: string): EduMode {
  const school = levelId === "EDU-10" || levelId === "EDU-12";
  const higher = ["EDU-DIPLOMA", "EDU-UG", "EDU-PG", "EDU-DOCTORATE"].includes(levelId ?? "");
  return {
    school,
    degree: !school && levelId !== "EDU-10",   // Class 10 and 12: no degree to enter
    field: levelId !== "EDU-10",                // Class 10: no subject area yet (Class 12 = stream)
    degreeRequired: higher,
    fieldRequired: higher,
  };
}
