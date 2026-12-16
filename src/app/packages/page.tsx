import { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { JsonLd } from "@/components/JsonLd";
import { PackageCard } from "@/components/packages/PackageCard";
import { DEFAULT_OG_IMAGE, SITE_URL } from "@/lib/constants/site";
import {
  CURRENCIES,
  DEPARTURE_CITIES,
  DISCLAIMER,
  DURATIONS,
  PACKAGE_CATEGORIES,
  categoryInfo,
  formatMonth,
  getAvailableCategories,
  getPackages,
  isPackageCategory,
  type DurationKey,
  type PackageCurrency,
  type PackageFilters,
} from "@/lib/packages";

// Updated instantly by the Sanity webhook (/api/revalidate); hourly is a fallback.
export const revalidate = 3600;

const PAGE_URL = `${SITE_URL}/packages`;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function parseFilters(sp: Record<string, string | string[] | undefined>): PackageFilters {
  const type = first(sp.type);
  const from = first(sp.from).toLowerCase();
  const to = first(sp.to).slice(0, 60);
  const month = first(sp.month);
  const duration = first(sp.duration);
  const currency = first(sp.currency).toUpperCase();
  const max = Number(first(sp.max));
  const stars = Number(first(sp.stars));
  return {
    type: isPackageCategory(type) ? type : undefined,
    from: DEPARTURE_CITIES.some((c) => c.toLowerCase() === from) ? from : undefined,
    to: to.length >= 2 ? to : undefined,
    month: /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : undefined,
    duration: duration in DURATIONS ? (duration as DurationKey) : undefined,
    currency: CURRENCIES.includes(currency as PackageCurrency) ? (currency as PackageCurrency) : undefined,
    max: Number.isFinite(max) && max > 0 ? Math.round(max) : undefined,
    stars: Number.isInteger(stars) && stars >= 1 && stars <= 5 ? stars : undefined,
    families: first(sp.families) === "1" || undefined,
  };
}

const cityName = (from?: string) => DEPARTURE_CITIES.find((c) => c.toLowerCase() === from);

/** Builds a /packages URL from filters, dropping empty values. */
function packagesHref(filters: Record<string, string | number | boolean | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === "" || value === false) continue;
    params.set(key, value === true ? "1" : String(value));
  }
  const query = params.toString();
  return query ? `/packages?${query}` : "/packages";
}

function headings(filters: PackageFilters) {
  const info = categoryInfo(filters.type);
  const city = cityName(filters.from);
  const subject = info?.plural ?? "Tour and Umrah packages";
  const h1 = city ? `${subject} from ${city}` : subject;
  return { info, city, h1 };
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const filters = parseFilters(await searchParams);
  const { info, city, h1 } = headings(filters);
  // Type and departure-city views are landing pages of their own; other
  // filter combinations canonicalise to them so they don't compete in search.
  const canonical = `${SITE_URL}${packagesHref({ type: filters.type, from: filters.from })}`;
  const title = info || city ? `${h1}: Compare Verified Agencies` : "Halal Tours & Umrah Packages from Verified Agencies";
  const description = info
    ? `Compare ${info.plural.toLowerCase()}${city ? ` departing from ${city}` : ""} from verified agencies. See what's included, hotels and prices, then ask the agency directly.`
    : "Compare Umrah packages, family tours, Islamic heritage tours and halal holidays from verified agencies. Filter by type, city, month and budget, then ask the agency.";
  return {
    title: `${title} | The Halal Explorer`,
    description,
    alternates: { canonical },
    openGraph: { images: [DEFAULT_OG_IMAGE], title, description, url: canonical, type: "website", siteName: "The Halal Explorer" },
  };
}

function nextMonths(count: number): string[] {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + i, 1));
    return d.toISOString().slice(0, 7);
  });
}

const fieldClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 focus:border-[#1D6A5B] focus:outline-none";

export default async function PackagesPage({ searchParams }: { searchParams: SearchParams }) {
  const filters = parseFilters(await searchParams);
  const { info, h1 } = headings(filters);
  const { type, ...otherFilters } = filters;
  const hasFilters = Object.values(otherFilters).some(Boolean);
  const [packages, available] = await Promise.all([getPackages(filters), getAvailableCategories()]);
  // Distinguishes "no match for these filters" from "no packages listed yet"
  const anyPackages = available.length > 0;
  const tabs = PACKAGE_CATEGORIES.filter((c) => available.includes(c.value) || c.value === type);

  return (
    <>
      <JsonLd
        data={{
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
            { "@type": "ListItem", position: 2, name: "Packages", item: PAGE_URL },
            ...(info
              ? [{ "@type": "ListItem", position: 3, name: info.plural, item: `${SITE_URL}${packagesHref({ type })}` }]
              : []),
          ],
        }}
      />
      {packages.length > 0 && (
        <JsonLd
          data={{
            "@type": "ItemList",
            itemListElement: packages.map((p, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: `${PAGE_URL}/${p.slug}`,
              name: p.title,
            })),
          }}
        />
      )}

      <section className="bg-[#0F1923] text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-16 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-white/70">
            <Link href="/" className="hover:text-white">Home</Link>
            <span className="mx-2">/</span>
            {info ? (
              <>
                <Link href="/packages" className="hover:text-white">Packages</Link>
                <span className="mx-2">/</span>
                <span className="text-white">{info.plural}</span>
              </>
            ) : (
              <span className="text-white">Packages</span>
            )}
          </nav>
          <h1 className="mb-4 text-4xl font-bold first-letter:uppercase md:text-5xl">{h1}</h1>
          <p className="max-w-2xl text-lg text-white/85">
            Umrah and Hajj, family tours to the northern areas, Islamic heritage tours and halal holidays from
            verified agencies. Compare what's included and the price, then ask the agency directly.
          </p>
          <p className="mt-4 inline-flex items-start gap-2 text-sm text-white/70">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" aria-hidden />
            We only list agencies whose licence we have checked, and for Umrah and Hajj, their Saudi partner too.
          </p>
        </div>
      </section>

      {tabs.length > 0 && (
        <nav aria-label="Package types" className="border-b border-gray-200 bg-white">
          <ul className="no-scrollbar mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-3 sm:px-6 lg:px-8">
            {[{ value: undefined, plural: "All packages" }, ...tabs].map((tab) => {
              const active = tab.value === type;
              return (
                <li key={tab.value ?? "all"} className="shrink-0">
                  <Link
                    href={packagesHref({ ...otherFilters, type: tab.value })}
                    aria-current={active ? "page" : undefined}
                    className={`inline-block rounded-full px-4 py-2 text-sm font-medium ${
                      active ? "bg-[#1D6A5B] text-white" : "bg-gray-100 text-gray-700 hover:bg-[#E8F5F1]"
                    }`}
                  >
                    {tab.plural}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      {/* Filters: a plain GET form, so filtered views are shareable and work without JavaScript */}
      <section className="border-b border-gray-200 bg-[#F9FAFB]">
        <form method="get" action="/packages" className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-4 py-5 sm:px-6 md:grid-cols-4 lg:px-8">
          {type && <input type="hidden" name="type" value={type} />}
          <label className="text-xs font-medium text-gray-700">
            Departing from
            <select name="from" defaultValue={filters.from ?? ""} className={`${fieldClass} mt-1`}>
              <option value="">Any city</option>
              {DEPARTURE_CITIES.map((c) => (
                <option key={c} value={c.toLowerCase()}>{c}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium text-gray-700">
            Where to
            <input
              name="to"
              type="search"
              defaultValue={filters.to ?? ""}
              placeholder="e.g. Naran, Hunza, Istanbul"
              className={`${fieldClass} mt-1`}
            />
          </label>
          <label className="text-xs font-medium text-gray-700">
            Month
            <select name="month" defaultValue={filters.month ?? ""} className={`${fieldClass} mt-1`}>
              <option value="">Any month</option>
              {nextMonths(12).map((m) => (
                <option key={m} value={m}>{formatMonth(m)}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium text-gray-700">
            Trip length
            <select name="duration" defaultValue={filters.duration ?? ""} className={`${fieldClass} mt-1`}>
              <option value="">Any length</option>
              {Object.entries(DURATIONS).map(([key, d]) => (
                <option key={key} value={key}>{d.label}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium text-gray-700">
            Currency
            <select name="currency" defaultValue={filters.currency ?? ""} className={`${fieldClass} mt-1`}>
              <option value="">Any</option>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium text-gray-700">
            Max price
            <input
              name="max"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              defaultValue={filters.max ?? ""}
              placeholder="No limit"
              className={`${fieldClass} mt-1`}
            />
          </label>
          <label className="text-xs font-medium text-gray-700">
            Hotels
            <select name="stars" defaultValue={filters.stars ? String(filters.stars) : ""} className={`${fieldClass} mt-1`}>
              <option value="">Any</option>
              <option value="3">3★ and up</option>
              <option value="4">4★ and up</option>
              <option value="5">5★</option>
            </select>
          </label>
          <div className="flex flex-col justify-end gap-2">
            <label className="inline-flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                name="families"
                value="1"
                defaultChecked={Boolean(filters.families)}
                className="h-4 w-4 rounded border-gray-300 accent-[#1D6A5B]"
              />
              Family-friendly only
            </label>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 rounded-lg bg-[#1D6A5B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#16574A]">
                Filter
              </button>
              {hasFilters && (
                <Link href={packagesHref({ type })} className="rounded-lg px-3 py-2.5 text-sm text-gray-600 hover:text-gray-900">
                  Clear
                </Link>
              )}
            </div>
          </div>
        </form>
      </section>

      <section className="bg-white py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {packages.length > 0 ? (
            <>
              <p className="mb-6 text-sm text-gray-600">
                {packages.length} {packages.length === 1 ? "package" : "packages"}
                {filters.max && !filters.currency && " (budget applies to prices in each package's own currency)"}
              </p>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {packages.map((pkg) => (
                  <PackageCard key={pkg._id} pkg={pkg} />
                ))}
              </div>
            </>
          ) : anyPackages ? (
            <div className="py-16 text-center">
              <p className="mb-4 text-gray-700">No packages match these filters.</p>
              <Link href="/packages" className="font-semibold text-[#1D6A5B] hover:underline">See all packages</Link>
            </div>
          ) : (
            <div className="mx-auto max-w-xl py-16 text-center">
              <h2 className="mb-3 text-2xl font-bold text-gray-900">Packages are coming soon</h2>
              <p className="mb-6 text-gray-600">
                We're adding Umrah packages and family tours from verified agencies. Meanwhile, read our Umrah guide and
                destination guides.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link href="/umrah" className="rounded-lg bg-[#1D6A5B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#16574A]">
                  Umrah Guide
                </Link>
                <Link href="/destinations" className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:border-[#1D6A5B]">
                  Destinations
                </Link>
              </div>
            </div>
          )}

          <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-xl bg-[#E8F5F1] p-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Are you a travel agency?</h2>
              <p className="text-sm text-gray-700">List your Umrah packages and tours and get inquiries straight to your inbox. Free while we launch.</p>
            </div>
            <Link href="/agencies/join" className="shrink-0 rounded-lg bg-[#1D6A5B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16574A]">
              List your packages
            </Link>
          </div>

          <p className="mt-6 rounded-xl bg-[#F9FAFB] p-4 text-xs leading-relaxed text-gray-600">{DISCLAIMER}</p>
        </div>
      </section>
    </>
  );
}
