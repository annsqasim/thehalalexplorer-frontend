/**
 * Packages listed by agencies (/packages, /agencies): Umrah and Hajj, family
 * tours, heritage tours, holidays and day trips.
 * Spec: docs/packages-marketplace.md. Schemas live in the
 * thehalalexplorer-cms repo (agency, tourPackage, inquiry).
 *
 * Visibility rules are enforced here, in every query: a package shows only
 * when it is published, approved and active, not past validUntil, and its
 * agency is active and verified.
 */

import { client } from "@/lib/sanity";
import type { PackageCategory, PackageCurrency, PriceBasis } from "@/lib/packages-format";

export * from "@/lib/packages-format";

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
export const CURRENCIES: PackageCurrency[] = ["PKR", "USD"];

/** Trip length buckets for the duration filter. */
export const DURATIONS = {
  day: { label: "Day trip", min: 1, max: 1 },
  short: { label: "2–4 days", min: 2, max: 4 },
  week: { label: "5–8 days", min: 5, max: 8 },
  long: { label: "9+ days", min: 9, max: 999 },
} as const;
export type DurationKey = keyof typeof DURATIONS;

export interface PackageHotel {
  city: string;
  name: string;
  stars?: number;
  nights?: number;
  distanceMeters?: number;
}

export interface AgencySummary {
  name: string;
  slug: string;
  city?: string;
  country?: string;
  isVerified: boolean;
  logoUrl?: string;
}

export interface PackageCard {
  _id: string;
  title: string;
  slug: string;
  category: PackageCategory;
  agency: AgencySummary;
  destinations: string[];
  country: string;
  departureCity: string;
  days: number;
  nights: number;
  currency: PackageCurrency;
  priceBasis: PriceBasis;
  months: string[];
  hotels: PackageHotel[];
  priceFrom: number;
  hotelStars: number | null;
  suitableFor: string[];
  includes: string[];
  isFeatured: boolean;
  imageUrl?: string;
}

export interface PackageDetail extends PackageCard {
  summary?: string;
  departureDates: string[];
  prices: { label: string; amount: number }[];
  itinerary: { title: string; description?: string }[];
  notes?: string;
  imageUrls: string[];
  validUntil?: string;
  agency: AgencySummary & { about?: string; whatsapp?: string; website?: string; registrationNumber?: string; saudiPartner?: string };
  updatedAt: string;
}

export interface AgencyProfile extends AgencySummary {
  about?: string;
  services: PackageCategory[];
  whatsapp?: string;
  website?: string;
  registrationNumber?: string;
  saudiPartner?: string;
  updatedAt: string;
}

export interface PackageFilters {
  type?: PackageCategory;
  /** Lower-case departure city, e.g. "karachi". */
  from?: string;
  /** Free text matched against places visited and the destination country. */
  to?: string;
  /** YYYY-MM */
  month?: string;
  duration?: DurationKey;
  /** Maximum "from" price, in `currency`. */
  max?: number;
  /** Minimum star level of the lowest-rated hotel. */
  stars?: number;
  currency?: PackageCurrency;
  families?: boolean;
  agencySlug?: string;
}

const today = () => new Date().toISOString().slice(0, 10);

const VISIBLE_AGENCY = `_type == "agency" && !(_id in path("drafts.**")) && isActive != false && isVerified == true`;
const VISIBLE_PACKAGE = `
  _type == "tourPackage" && defined(slug.current) && !(_id in path("drafts.**"))
  && coalesce(status, "approved") == "approved" && isActive != false
  && (!defined(validUntil) || validUntil >= $today)
  && agency->isActive != false && agency->isVerified == true
`;

const agencyFields = `
  name,
  "slug": slug.current,
  city,
  country,
  "isVerified": coalesce(isVerified, false),
  "logoUrl": logo.asset->url
`;
const agencySummary = `{${agencyFields}}`;

const cardFields = `
  _id,
  title,
  "slug": slug.current,
  category,
  "agency": agency->${agencySummary},
  "destinations": coalesce(destinations, []),
  country,
  departureCity,
  days,
  nights,
  currency,
  "priceBasis": coalesce(priceBasis, "per-person"),
  "months": coalesce(months, []),
  "hotels": coalesce(hotels[]{city, name, stars, nights, distanceMeters}, []),
  "priceFrom": math::min(prices[].amount),
  "hotelStars": math::min(hotels[defined(stars)].stars),
  "suitableFor": coalesce(suitableFor, []),
  "includes": coalesce(includes, []),
  "isFeatured": coalesce(isFeatured, false),
  "imageUrl": images[0].asset->url
`;

// Listings change rarely; inquiries are never cached.
const CACHE = { next: { revalidate: 3600, tags: ["tourPackage"] } };

export async function getPackages(filters: PackageFilters = {}): Promise<PackageCard[]> {
  const duration = filters.duration ? DURATIONS[filters.duration] : null;
  const params = {
    today: today(),
    type: filters.type ?? "",
    from: filters.from?.toLowerCase() ?? "",
    // GROQ match is word-prefix and case-insensitive: "nara" finds "Naran".
    to: filters.to ? `${filters.to.replace(/[*"\\]/g, "")}*` : "",
    month: filters.month ?? "",
    currency: filters.currency ?? "",
    minDays: duration?.min ?? 0,
    maxDays: duration?.max ?? 0,
    max: filters.max ?? 0,
    stars: filters.stars ?? 0,
    families: Boolean(filters.families),
    agency: filters.agencySlug ?? "",
  };
  try {
    return await client.fetch<PackageCard[]>(
      `*[${VISIBLE_PACKAGE}
        && ($type == "" || category == $type)
        && ($from == "" || lower(departureCity) == $from)
        && ($to == "" || destinations[] match $to || country match $to)
        && ($month == "" || $month in months)
        && ($currency == "" || currency == $currency)
        && ($minDays == 0 || (days >= $minDays && days <= $maxDays))
        && (!$families || "families" in suitableFor)
        && ($agency == "" || agency->slug.current == $agency)
      ]{${cardFields}}
      [($max == 0 || priceFrom <= $max) && ($stars == 0 || hotelStars >= $stars)]
      | order(isFeatured desc, priceFrom asc)`,
      params,
      CACHE
    );
  } catch {
    return [];
  }
}

export async function getPackage(slug: string): Promise<PackageDetail | null> {
  try {
    return await client.fetch<PackageDetail | null>(
      `*[${VISIBLE_PACKAGE} && slug.current == $slug][0]{
        ${cardFields},
        summary,
        "departureDates": coalesce(departureDates, []),
        "prices": coalesce(prices[]{label, amount}, []),
        "itinerary": coalesce(itinerary[]{title, description}, []),
        notes,
        "imageUrls": coalesce(images[].asset->url, []),
        validUntil,
        "agency": agency->{
          ${agencyFields},
          about, whatsapp, website, registrationNumber, saudiPartner
        },
        "updatedAt": _updatedAt
      }`,
      { slug, today: today() },
      CACHE
    );
  } catch {
    return null;
  }
}

export async function getAgency(slug: string): Promise<AgencyProfile | null> {
  try {
    return await client.fetch<AgencyProfile | null>(
      `*[${VISIBLE_AGENCY} && slug.current == $slug][0]{
        ${agencyFields},
        "services": coalesce(services, []),
        about, whatsapp, website, registrationNumber, saudiPartner,
        "updatedAt": _updatedAt
      }`,
      { slug },
      CACHE
    );
  } catch {
    return null;
  }
}

/** Package types that have at least one visible package, for filter chips. */
export async function getAvailableCategories(): Promise<PackageCategory[]> {
  try {
    return await client.fetch<PackageCategory[]>(
      `array::unique(*[${VISIBLE_PACKAGE}].category)`,
      { today: today() },
      CACHE
    );
  } catch {
    return [];
  }
}

/** Slugs and edit dates for the sitemap. */
export async function getPackageSitemapEntries(): Promise<{
  packages: { slug: string; updatedAt: string }[];
  agencies: { slug: string; updatedAt: string }[];
}> {
  try {
    return await client.fetch(
      `{
        "packages": *[${VISIBLE_PACKAGE}]{"slug": slug.current, "updatedAt": _updatedAt},
        "agencies": *[${VISIBLE_AGENCY} && defined(slug.current)]{"slug": slug.current, "updatedAt": _updatedAt}
      }`,
      { today: today() },
      CACHE
    );
  } catch {
    return { packages: [], agencies: [] };
  }
}
