export type SubjectCategory =
  | "Economics"
  | "Accounting & Finance"
  | "Law & Business"
  | "General";

const ECONOMICS = [
  "microeconomics",
  "macroeconomics",
  "econometrics",
  "international economics",
  "public economics",
  "development economics",
  "statistical methods for economics",
  "mathematical methods for economics",
  "money and financial markets",
];

const ACCOUNTING = [
  "financial accounting",
  "corporate accounting",
  "cost accounting",
  "financial management",
  "fundamentals of investment",
  "auditing and corporate governance",
];

const LAW_BUSINESS = [
  "business law",
  "business laws",
  "company law",
  "income tax law and practice",
  "human resource management",
  "marketing management",
  "business statistics",
  "business mathematics",
  "indian economy",
];

export function subjectCategory(subject: string | null | undefined): SubjectCategory {
  const s = (subject ?? "").toLowerCase();
  if (LAW_BUSINESS.some((k) => s.includes(k))) return "Law & Business";
  if (ACCOUNTING.some((k) => s.includes(k))) return "Accounting & Finance";
  if (ECONOMICS.some((k) => s.includes(k))) return "Economics";
  return "General";
}

export const CATEGORY_STYLES: Record<
  SubjectCategory,
  { block: string; spine: string; title: string; label: string }
> = {
  Economics: {
    block: "relative bg-sky-600",
    spine: "bg-sky-800",
    title: "text-sky-50",
    label: "bg-sky-800/60 text-sky-50",
  },
  "Accounting & Finance": {
    block: "relative bg-emerald-600",
    spine: "bg-emerald-800",
    title: "text-emerald-50",
    label: "bg-emerald-800/60 text-emerald-50",
  },
  "Law & Business": {
    block: "relative bg-amber-500",
    spine: "bg-amber-700",
    title: "text-amber-50",
    label: "bg-amber-700/60 text-amber-50",
  },
  General: {
    block: "relative bg-stone-500",
    spine: "bg-stone-700",
    title: "text-stone-50",
    label: "bg-stone-700/60 text-stone-50",
  },
};
