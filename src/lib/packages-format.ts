/** Pure helpers for packages, safe to import in client components. */

export type PackageCurrency = "PKR" | "USD";

/**
 * Package types, in filter order. Keep in sync with PACKAGE_CATEGORIES in
 * the CMS repo (schemaTypes/packageCategories.js).
 */
export const PACKAGE_CATEGORIES = [
  { value: "umrah", label: "Umrah", plural: "Umrah packages" },
  { value: "hajj", label: "Hajj", plural: "Hajj packages" },
  { value: "family-tour", label: "Family tour", plural: "Family tours" },
  { value: "heritage-tour", label: "Islamic heritage tour", plural: "Islamic heritage tours" },
  { value: "holiday", label: "Halal holiday", plural: "Halal holidays" },
  { value: "day-trip", label: "Day trip", plural: "Day trips and excursions" },
] as const;

export type PackageCategory = (typeof PACKAGE_CATEGORIES)[number]["value"];

export const PILGRIMAGE: PackageCategory[] = ["umrah", "hajj"];

/** Keep in sync with DEPARTURE_CITIES in the CMS repo (schemaTypes/packageCategories.js). */
export const DEPARTURE_CITIES = [
  "Karachi",
  "Lahore",
  "Islamabad",
  "Rawalpindi",
  "Peshawar",
  "Multan",
  "Faisalabad",
  "Quetta",
  "Singapore",
  "Other",
] as const;

/** Inclusion options, as in the CMS tourPackage schema. */
export const PACKAGE_INCLUDES = [
  "visa",
  "flights",
  "airport transfers",
  "transport",
  "Makkah–Madinah transport",
  "Haramain train",
  "jeep safari",
  "hotel stay",
  "breakfast",
  "half board",
  "full board",
  "guide",
  "Ziyarat",
  "entry tickets",
  "insurance",
] as const;

export function categoryInfo(value?: string) {
  return PACKAGE_CATEGORIES.find((c) => c.value === value);
}

export function isPackageCategory(value: string): value is PackageCategory {
  return PACKAGE_CATEGORIES.some((c) => c.value === value);
}

export const SUITABLE_FOR: Record<string, string> = {
  families: "Families with children",
  couples: "Couples",
  women: "Women-only groups",
  seniors: "Seniors",
  solo: "Solo travellers",
};

export type PriceBasis = "per-person" | "per-group";

export function priceBasisLabel(basis: PriceBasis): string {
  return basis === "per-group" ? "per family / group" : "per person";
}

export const DISCLAIMER =
  "Packages are sold by the agency, not by The Halal Explorer. Check the agency's registration and get the final price and terms in writing before you pay.";

export function formatPrice(amount: number, currency: PackageCurrency): string {
  const n = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(amount);
  return currency === "PKR" ? `Rs ${n}` : `$${n}`;
}

const monthFormat = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
export function formatMonth(month: string): string {
  const date = new Date(`${month}-01T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? month : monthFormat.format(date);
}

export function formatDistance(meters?: number | null): string | null {
  if (meters === undefined || meters === null) return null;
  return meters < 1000 ? `${Math.round(meters)} m from the Haram` : `${(meters / 1000).toFixed(1)} km from the Haram`;
}

/** "5 days, 4 nights", or "Day trip" for one day with no nights. */
export function formatDuration(days: number, nights: number): string {
  if (nights === 0) return days === 1 ? "Day trip" : `${days} days`;
  return `${days} ${days === 1 ? "day" : "days"}, ${nights} ${nights === 1 ? "night" : "nights"}`;
}

export function whatsappLink(number: string, text: string): string {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}
