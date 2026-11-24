export const PURPOSES = [
  { code: "veda_seva", label: "Veda Seva", desc: "Free Vedabhyasa classes, teachers and study material" },
  { code: "gou_seva", label: "Gou Seva", desc: "Care and protection of cows" },
  { code: "dharma_prachara_seva", label: "Dharma Prachara Seva", desc: "Nitya Karma awareness, recitations and outreach" },
  { code: "other_seva", label: "Other Sevas", desc: "Tell us which seva you wish to support" },
] as const;

export type PurposeCode = (typeof PURPOSES)[number]["code"];

export const PURPOSE_LABELS: Record<string, string> = Object.fromEntries(PURPOSES.map((p) => [p.code, p.label]));

export function isPurposeCode(v: unknown): v is PurposeCode {
  return typeof v === "string" && v in PURPOSE_LABELS;
}

export const MIN_AMOUNT_RUPEES = 1;
export const MAX_AMOUNT_RUPEES = 1_000_000;
