import { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Inbox, ListChecks } from "lucide-react";
import { DEFAULT_OG_IMAGE, SITE_URL } from "@/lib/constants/site";
import { AgencyApplicationForm } from "./AgencyApplicationForm";

const PAGE_URL = `${SITE_URL}/agencies/join`;
const title = "List Your Umrah Packages and Tours";
const description =
  "Travel agencies: list your Umrah packages, family tours and halal holidays on The Halal Explorer and get inquiries from Muslim travellers. Free while we launch.";

export const metadata: Metadata = {
  title: `${title} | The Halal Explorer`,
  description,
  alternates: { canonical: PAGE_URL },
  openGraph: { images: [DEFAULT_OG_IMAGE], title, description, url: PAGE_URL, type: "website", siteName: "The Halal Explorer" },
};

const steps = [
  { icon: ListChecks, title: "Apply", text: "Tell us about your agency and the packages you offer. It takes about five minutes." },
  { icon: BadgeCheck, title: "We verify", text: "We check your licence, and your Saudi partner for Umrah and Hajj, then approve you." },
  { icon: Inbox, title: "Get inquiries", text: "Your packages go live and travellers' inquiries arrive in your inbox, with a WhatsApp button too." },
];

export default function JoinPage() {
  return (
    <>
      <section className="bg-[#0F1923] text-white">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 md:py-16 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-white/70">
            <Link href="/" className="hover:text-white">Home</Link>
            <span className="mx-2">/</span>
            <Link href="/packages" className="hover:text-white">Packages</Link>
            <span className="mx-2">/</span>
            <span className="text-white">For agencies</span>
          </nav>
          <h1 className="mb-4 text-4xl font-bold md:text-5xl">{title}</h1>
          <p className="max-w-2xl text-lg text-white/85">
            Reach Muslim travellers planning Umrah, Hajj, family trips to the northern areas, heritage tours and halal
            holidays. Listing is free while we launch.
          </p>
          <p className="mt-4 text-sm text-white/70">
            Already approved? <Link href="/partner/login" className="font-medium text-white underline">Sign in to the agency portal</Link>.
          </p>
        </div>
      </section>

      <section className="border-b border-gray-200 bg-[#F9FAFB]">
        <ol className="mx-auto grid max-w-5xl gap-6 px-4 py-10 sm:px-6 md:grid-cols-3 lg:px-8">
          {steps.map((step, i) => (
            <li key={step.title} className="flex gap-3">
              <step.icon className="h-6 w-6 shrink-0 text-[#1D6A5B]" aria-hidden />
              <div>
                <p className="font-semibold text-gray-900">{i + 1}. {step.title}</p>
                <p className="text-sm text-gray-600">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-white py-12">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <AgencyApplicationForm />
        </div>
      </section>
    </>
  );
}
