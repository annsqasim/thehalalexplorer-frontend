/** Client-safe labels for the agency portal (/partner). */

/** Inquiry statuses an agency can set. "new" inquiries are shown as "sent" once emailed. */
export const INQUIRY_STATUSES = [
  { value: "sent", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "booked", label: "Booked" },
  { value: "spam", label: "Spam" },
] as const;

export type InquiryStatus = (typeof INQUIRY_STATUSES)[number]["value"];

export function isInquiryStatus(value: unknown): value is InquiryStatus {
  return INQUIRY_STATUSES.some((s) => s.value === value);
}

/** Package editor state. Number fields are strings while typing. */
export interface PackageFormValues {
  title: string;
  category: string;
  summary: string;
  destinations: string; // comma separated
  country: string;
  departureCity: string;
  days: string;
  nights: string;
  months: string[];
  departureDates: string; // one per line
  hotels: { city: string; name: string; stars: string; nights: string; distanceMeters: string }[];
  itinerary: { title: string; description: string }[];
  suitableFor: string[];
  currency: "PKR" | "USD";
  priceBasis: "per-person" | "per-group";
  prices: { label: string; amount: string }[];
  includes: string[];
  notes: string;
  images: { id: string; url: string }[];
  validUntil: string;
}

type Doc = Record<string, unknown>;
const text = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown) => (typeof v === "number" ? String(v) : "");
const list = (v: unknown): Doc[] => (Array.isArray(v) ? (v as Doc[]) : []);
const texts = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

/** Editor values from a tourPackage document whose images are projected as {id, url}. */
export function packageToFormValues(doc: Doc): PackageFormValues {
  return {
    title: text(doc.title),
    category: text(doc.category) || "umrah",
    summary: text(doc.summary),
    destinations: texts(doc.destinations).join(", "),
    country: text(doc.country),
    departureCity: text(doc.departureCity) || "Other",
    days: num(doc.days),
    nights: num(doc.nights),
    months: texts(doc.months),
    departureDates: texts(doc.departureDates).join("\n"),
    hotels: list(doc.hotels).map((h) => ({
      city: text(h.city),
      name: text(h.name),
      stars: num(h.stars),
      nights: num(h.nights),
      distanceMeters: num(h.distanceMeters),
    })),
    itinerary: list(doc.itinerary).map((d) => ({ title: text(d.title), description: text(d.description) })),
    suitableFor: texts(doc.suitableFor),
    currency: doc.currency === "USD" ? "USD" : "PKR",
    priceBasis: doc.priceBasis === "per-group" ? "per-group" : "per-person",
    prices: list(doc.prices).map((p) => ({ label: text(p.label), amount: num(p.amount) })),
    includes: texts(doc.includes),
    notes: text(doc.notes),
    images: list(doc.images).filter((i) => typeof i.id === "string" && typeof i.url === "string") as { id: string; url: string }[],
    validUntil: text(doc.validUntil),
  };
}

/** How an agency sees a package's review state. */
export function packageStatusLabel(
  row: { status?: string; isPublished: boolean; hasDraft: boolean; isActive: boolean; validUntil?: string },
  agencyVerified: boolean
) {
  const today = new Date().toISOString().slice(0, 10);
  if (row.status === "rejected") return { label: "Changes needed", tone: "red" as const };
  if (!row.isPublished) return { label: "Waiting for review", tone: "amber" as const };
  if (!row.isActive) return { label: "Paused", tone: "gray" as const };
  if (row.validUntil && row.validUntil < today) return { label: "Expired", tone: "gray" as const };
  // Approved packages only show on the site once the agency's licence is verified.
  if (!agencyVerified) return { label: "Approved · shows once you're verified", tone: "amber" as const };
  if (row.hasDraft) return { label: "Live · update in review", tone: "green" as const };
  return { label: "Live", tone: "green" as const };
}
