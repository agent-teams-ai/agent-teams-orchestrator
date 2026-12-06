export const caps = Object.freeze({ compiler: 180_000, runtime: 120_000, source: 60_000, whole: 600_000 });
export type StageKind = "compiler" | "runtime" | "source";
export const isStageKind = (value: unknown): value is StageKind =>
  value === "compiler" || value === "runtime" || value === "source";
