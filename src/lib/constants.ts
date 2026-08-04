export const SEMESTERS = [
  "1st Semester",
  "2nd Semester",
  "3rd Semester",
  "4th Semester",
  "5th Semester",
  "6th Semester",
  "7th Semester",
  "8th Semester",
] as const;

export const CONDITIONS = ["Like New", "Good", "Fair", "Worn"] as const;

export const LISTING_TYPES = ["Sell", "Exchange"] as const;

export const COLLEGE_YEARS = ["1st year", "2nd year", "3rd year", "4th year", "Postgraduate"] as const;

export const SUBJECTS = [
  "Microeconomics",
  "Macroeconomics",
  "Financial Accounting",
  "Business Law",
  "Statistics",
  "Mathematics",
  "Physics",
  "Chemistry",
  "Computer Science",
  "English Literature",
  "Political Science",
  "History",
  "Psychology",
  "Sociology",
  "Commerce",
  "Other",
] as const;

export const CONDITION_STYLES: Record<string, string> = {
  "Like New": "bg-emerald-100 text-emerald-800 border-emerald-200",
  Good: "bg-sky-100 text-sky-800 border-sky-200",
  Fair: "bg-amber-100 text-amber-800 border-amber-200",
  Worn: "bg-stone-200 text-stone-700 border-stone-300",
};

export function formatPrice(price: number | null, listingType: string) {
  if (listingType === "Exchange") return "Exchange";
  if (price === null || price === undefined) return "Free";
  return `₹${Number(price).toLocaleString("en-IN")}`;
}