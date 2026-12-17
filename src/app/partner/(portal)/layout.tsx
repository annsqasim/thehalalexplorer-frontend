import type { Metadata } from "next";
import Link from "next/link";
import { requirePartner } from "@/lib/server/partner-auth";

// Agency portal: everything under here needs a signed-in, approved agency.

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Agency portal | The Halal Explorer",
  robots: { index: false, follow: false },
};

const NAV = [
  { href: "/partner", label: "Overview" },
  { href: "/partner/packages", label: "Packages" },
  { href: "/partner/inquiries", label: "Inquiries" },
];

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const agency = await requirePartner();
  return (
    <div className="min-h-[70vh] bg-gray-50">
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-[#1D6A5B]">Agency portal</p>
            <p className="truncate font-semibold text-gray-900">{agency.name}</p>
          </div>
          <nav aria-label="Agency portal" className="flex items-center gap-1 text-sm">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} className="rounded-lg px-3 py-2 font-medium text-gray-700 hover:bg-[#E8F5F1] hover:text-[#1D6A5B]">
                {item.label}
              </Link>
            ))}
            <form action="/api/partner/logout" method="post">
              <button type="submit" className="rounded-lg px-3 py-2 font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-900">
                Sign out
              </button>
            </form>
          </nav>
        </div>
      </div>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">{children}</div>
    </div>
  );
}
