// R2 pilot timing configuration. Not a public release authorization.
export const r2AgeBandTimings = [
  { id: "up-to-8", minAge: 0, maxAge: 8, questionCount: 30, durationSeconds: 750 },
  { id: "9-12", minAge: 9, maxAge: 12, questionCount: 30, durationSeconds: 900 },
  { id: "13-15", minAge: 13, maxAge: 15, questionCount: 30, durationSeconds: 1200 },
  { id: "16-plus", minAge: 16, maxAge: null, questionCount: 30, durationSeconds: 1350 },
] as const;
