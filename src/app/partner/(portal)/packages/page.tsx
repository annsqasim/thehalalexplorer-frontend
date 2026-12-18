import Link from "next/link";
import { Plus } from "lucide-react";
import { PackageActiveToggle } from "@/components/partner/PackageActiveToggle";
import { StatusPill } from "@/components/partner/StatusPill";
import { categoryInfo } from "@/lib/packages-format";
import { packageStatusLabel } from "@/lib/partner-format";
import { requirePartner } from "@/lib/server/partner-auth";
import { listAgencyPackages } from "@/lib/server/partner-packages";

const SAVED: Record<string, string> = {
  new: "Thanks! Your package was sent for review. We'll email you when it's live.",
  updated: "Your changes were sent for review.",
};

type Props = { searchParams: Promise<{ saved?: string }> };

export default async function PartnerPackages({ searchParams }: Props) {
  const agency = await requirePartner();
  const { saved } = await searchParams;
  const packages = await listAgencyPackages(agency._id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Your packages</h1>
        <Link href="/partner/packages/new" className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D6A5B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#16574A]">
          <Plus className="h-4 w-4" /> Add a package
        </Link>
      </div>
      {saved && SAVED[saved] && <p role="status" className="rounded-lg bg-[#E8F5F1] p-3 text-sm text-gray-800">{SAVED[saved]}</p>}

      {packages.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center text-gray-600">
          <p className="mb-3">You haven&apos;t added any packages yet.</p>
          <Link href="/partner/packages/new" className="font-semibold text-[#1D6A5B] underline">Add your first package</Link>
        </div>
      ) : (
        <ul className="divide-y divide-gray-200 overflow-hidden rounded-2xl border border-gray-200 bg-white">
          {packages.map((p) => {
            const status = packageStatusLabel(p, agency.isVerified);
            return (
              <li key={p.id} className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <StatusPill {...status} />
                    <span className="text-xs text-gray-500">{categoryInfo(p.category)?.label ?? p.category}</span>
                  </div>
                  <p className="font-semibold text-gray-900">{p.title}</p>
                  {p.status === "rejected" && p.reviewNote && (
                    <p className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-800"><strong>What to change:</strong> {p.reviewNote}</p>
                  )}
                  <p className="mt-1 text-xs text-gray-500">
                    Updated {new Date(p.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    {p.validUntil && ` · valid until ${p.validUntil}`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {p.isPublished && p.slug && status.label.startsWith("Live") && agency.isVerified && (
                    <Link href={`/packages/${p.slug}`} className="rounded-lg px-3 py-1.5 text-sm font-medium text-[#1D6A5B] hover:bg-[#E8F5F1]">View</Link>
                  )}
                  <Link href={`/partner/packages/${p.id}`} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50">Edit</Link>
                  {p.isPublished && <PackageActiveToggle id={p.id} active={p.isActive} />}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
