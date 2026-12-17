import { Metadata } from "next";
import Link from "next/link";
import { SITE_URL } from "@/lib/constants/site";
import { BadgeCode } from "./BadgeCode";

const PAGE_URL = `${SITE_URL}/partner/badge`;

export const metadata: Metadata = {
  title: "Verified Agency Badge | The Halal Explorer",
  description: "Approved agencies: add the Verified Agency badge to your website so travellers can see your packages and licence check on The Halal Explorer.",
  alternates: { canonical: PAGE_URL },
  robots: { index: false, follow: true },
};

export default function BadgePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-gray-500">
        <Link href="/" className="hover:text-gray-900">Home</Link>
        <span className="mx-2">/</span>
        <Link href="/agencies/join" className="hover:text-gray-900">For agencies</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-900">Badge</span>
      </nav>
      <h1 className="mb-4 text-3xl font-bold text-gray-900 md:text-4xl">Add the Verified Agency badge to your website</h1>
      <p className="mb-2 text-gray-700">
        Show travellers that your licence has been checked. The badge links to your agency page, where they can see your
        packages and send you inquiries.
      </p>
      <p className="mb-8 text-sm text-gray-500">
        Only for approved agencies. <Link href="/partner/login" className="text-[#1D6A5B] underline">Sign in to the agency portal</Link> to manage your packages. Not approved yet? <Link href="/agencies/join" className="text-[#1D6A5B] underline">Apply to list your packages</Link>.
      </p>
      <BadgeCode siteUrl={SITE_URL} />
    </div>
  );
}
