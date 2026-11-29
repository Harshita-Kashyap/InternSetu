export type EduMode = { degree: boolean; field: boolean; degreeRequired: boolean; fieldRequired: boolean; school: boolean };

export function eduMode(levelId?: string): EduMode {
  const school = levelId === "EDU-10" || levelId === "EDU-12";
  const higher = ["EDU-DIPLOMA", "EDU-UG", "EDU-PG", "EDU-DOCTORATE"].includes(levelId ?? "");
  return {
    school,
    degree: !school && levelId !== "EDU-10",
    field: levelId !== "EDU-10",
    degreeRequired: higher,
    fieldRequired: higher,
  };
}
