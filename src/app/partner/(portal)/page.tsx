import Link from "next/link";
import { BadgeCheck, Inbox, Package, Plus } from "lucide-react";
import { packageStatusLabel } from "@/lib/partner-format";
import { requirePartner } from "@/lib/server/partner-auth";
import { listAgencyInquiries } from "@/lib/server/partner-inquiries";
import { listAgencyPackages } from "@/lib/server/partner-packages";

export default async function PartnerHome() {
  const agency = await requirePartner();
  const [packages, inquiries] = await Promise.all([listAgencyPackages(agency._id), listAgencyInquiries(agency._id, 200)]);
  const labels = packages.map((p) => packageStatusLabel(p, agency.isVerified).label);
  const live = labels.filter((l) => l.startsWith("Live")).length;
  const inReview = labels.filter((l) => l === "Waiting for review").length;
  const needsChanges = labels.filter((l) => l === "Changes needed").length;
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const recentInquiries = inquiries.filter((i) => i.createdAt > monthAgo).length;
  const newInquiries = inquiries.filter((i) => i.status === "new" || i.status === "sent").length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Assalamu alaikum</h1>
        <Link href="/partner/packages/new" className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D6A5B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#16574A]">
          <Plus className="h-4 w-4" /> Add a package
        </Link>
      </div>

      {!agency.isVerified && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <p className="mb-1 font-semibold">Your licence check isn&apos;t finished yet</p>
          <p>You can add packages now. They&apos;ll show on the site once we&apos;ve verified your licence and approved them.</p>
        </div>
      )}
      {needsChanges > 0 && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          {needsChanges === 1 ? "One package needs" : `${needsChanges} packages need`} changes before it can go live.{" "}
          <Link href="/partner/packages" className="font-semibold underline">See what to change</Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Link href="/partner/packages" className="rounded-2xl border border-gray-200 bg-white p-5 hover:border-[#1D6A5B]">
          <Package className="mb-3 h-5 w-5 text-[#1D6A5B]" />
          <p className="text-3xl font-bold text-gray-900">{live}</p>
          <p className="text-sm text-gray-600">live {live === 1 ? "package" : "packages"}{inReview > 0 && ` · ${inReview} in review`}</p>
        </Link>
        <Link href="/partner/inquiries" className="rounded-2xl border border-gray-200 bg-white p-5 hover:border-[#1D6A5B]">
          <Inbox className="mb-3 h-5 w-5 text-[#1D6A5B]" />
          <p className="text-3xl font-bold text-gray-900">{recentInquiries}</p>
          <p className="text-sm text-gray-600">inquiries in the last 30 days{newInquiries > 0 && ` · ${newInquiries} to follow up`}</p>
        </Link>
        <Link href="/partner/badge" className="rounded-2xl border border-gray-200 bg-white p-5 hover:border-[#1D6A5B]">
          <BadgeCheck className="mb-3 h-5 w-5 text-[#1D6A5B]" />
          <p className="font-semibold text-gray-900">Verified badge</p>
          <p className="text-sm text-gray-600">Add it to your website so travellers can find your packages.</p>
        </Link>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 text-sm text-gray-700">
        <h2 className="mb-2 font-semibold text-gray-900">How it works</h2>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Add a package with its hotels, dates, prices and photos.</li>
          <li>We review it, usually within two working days, and email you if anything needs changing.</li>
          <li>Once it&apos;s live, travellers&apos; inquiries are emailed to you and listed under Inquiries.</li>
          <li>Edits to a live package are reviewed too; the current version stays live until then. Pause a package any time.</li>
        </ol>
        {agency.isVerified && agency.slug && (
          <p className="mt-3">
            Your public page: <Link href={`/agencies/${agency.slug}`} className="text-[#1D6A5B] underline">thehalalexplorer.com/agencies/{agency.slug}</Link>
          </p>
        )}
      </div>
    </div>
  );
}
