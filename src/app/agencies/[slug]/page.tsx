import { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { JsonLd } from "@/components/JsonLd";
import { WhatsappButton } from "@/components/packages/InquiryForm";
import { PackageCard, VerifiedBadge } from "@/components/packages/PackageCard";
import { DEFAULT_OG_IMAGE, MAX_TITLE, SITE_URL, brandTitle } from "@/lib/constants/site";
import { DISCLAIMER, categoryInfo, getAgency, getPackages } from "@/lib/packages";

// Updated instantly by the Sanity webhook (/api/revalidate); hourly is a fallback.
export const revalidate = 3600;

type Params = Promise<{ slug: string }>;

/** "Umrah packages and family tours", from the agency's listed services. */
function servicesText(services: string[]): string {
  const names: string[] = services.flatMap((s) => categoryInfo(s)?.plural ?? []);
  if (names.length === 0) return "Tour packages";
  // Lower-case all but the first, except proper nouns (Umrah, Hajj, Islamic).
  const words = names.map((n, i) => (i === 0 || /^(Umrah|Hajj|Islamic)/.test(n) ? n : n[0].toLowerCase() + n.slice(1)));
  return words.length === 1 ? words[0] : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const agency = await getAgency(slug);
  if (!agency) return {};
  const url = `${SITE_URL}/agencies/${agency.slug}`;
  const offers = servicesText(agency.services);
  const city = agency.city ? agency.city.replace(/\b\w/g, (c) => c.toUpperCase()) : "";
  const full = `${agency.name}: ${offers}${city ? ` from ${city}` : ""}`;
  // Long service lists get cut off in Google; fall back to a short form.
  const title = full.length <= MAX_TITLE ? full : `${agency.name}: Packages${city ? ` from ${city}` : ""}`;
  const description =
    agency.about?.slice(0, 155) ||
    `${offers} from ${agency.name}, a verified agency${agency.city ? ` in ${agency.city}` : ""}. Compare what's included and prices, then send an inquiry.`;
  return {
    title: brandTitle(title),
    description,
    alternates: { canonical: url },
    openGraph: { images: [agency.logoUrl ?? DEFAULT_OG_IMAGE], title, description, url, type: "website", siteName: "The Halal Explorer" },
  };
}

export default async function AgencyPage({ params }: { params: Params }) {
  const { slug } = await params;
  const agency = await getAgency(slug);
  if (!agency) notFound();
  const packages = await getPackages({ agencySlug: agency.slug });
  const url = `${SITE_URL}/agencies/${agency.slug}`;

  return (
    <>
      <JsonLd
        data={{
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
            { "@type": "ListItem", position: 2, name: "Packages", item: `${SITE_URL}/packages` },
            { "@type": "ListItem", position: 3, name: agency.name, item: url },
          ],
        }}
      />
      <JsonLd
        data={{
          "@type": "TravelAgency",
          name: agency.name,
          url,
          ...(agency.logoUrl ? { logo: agency.logoUrl } : {}),
          ...(agency.website ? { sameAs: [agency.website] } : {}),
          ...(agency.city ? { address: { "@type": "PostalAddress", addressLocality: agency.city, addressCountry: agency.country } } : {}),
        }}
      />

      <section className="bg-[#0F1923] text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-14 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-white/70">
            <Link href="/" className="hover:text-white">Home</Link>
            <span className="mx-2">/</span>
            <Link href="/packages" className="hover:text-white">Packages</Link>
          </nav>
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="flex items-start gap-4">
              {agency.logoUrl && (
                <Image src={agency.logoUrl} alt={`${agency.name} logo`} width={72} height={72} className="rounded-xl bg-white object-contain p-1" />
              )}
              <div>
                <h1 className="mb-2 text-3xl font-bold md:text-4xl">{agency.name}</h1>
                <p className="flex flex-wrap items-center gap-3 text-sm text-white/80">
                  {[agency.city, agency.country].filter(Boolean).join(", ")}
                  {agency.isVerified && <VerifiedBadge />}
                </p>
              </div>
            </div>
            {agency.whatsapp && (
              <div className="w-full md:w-60">
                <WhatsappButton number={agency.whatsapp} text={`Assalamu alaikum, I found ${agency.name} on The Halal Explorer and have a question about your packages.`} />
              </div>
            )}
          </div>
          {agency.about && <p className="mt-6 max-w-3xl leading-relaxed text-white/85">{agency.about}</p>}
          <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-2 text-sm text-white/75">
            {agency.registrationNumber && (
              <div><dt className="inline text-white">Licence: </dt><dd className="inline">{agency.registrationNumber}</dd></div>
            )}
            {agency.saudiPartner && (
              <div><dt className="inline text-white">Saudi partner: </dt><dd className="inline">{agency.saudiPartner}</dd></div>
            )}
            {agency.website && (
              <div>
                <a href={agency.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 underline hover:text-white">
                  Website <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </a>
              </div>
            )}
          </dl>
        </div>
      </section>

      <section className="bg-white py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-6 text-2xl font-bold text-gray-900">Packages</h2>
          {packages.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {packages.map((pkg) => (
                <PackageCard key={pkg._id} pkg={pkg} />
              ))}
            </div>
          ) : (
            <p className="text-gray-600">This agency has no packages listed right now.</p>
          )}
          <p className="mt-10 rounded-xl bg-[#F9FAFB] p-4 text-xs leading-relaxed text-gray-600">{DISCLAIMER}</p>
        </div>
      </section>
    </>
  );
}
