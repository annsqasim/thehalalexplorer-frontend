import Link from "next/link";
import { notFound } from "next/navigation";
import { PackageForm } from "@/components/partner/PackageForm";
import { packageToFormValues } from "@/lib/partner-format";
import { writeClient } from "@/lib/server/forms";
import { requirePartner } from "@/lib/server/partner-auth";

type Props = { params: Promise<{ id: string }> };

export default async function EditPackagePage({ params }: Props) {
  const agency = await requirePartner();
  const { id } = await params;
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) notFound();

  // The agency edits its latest version: the draft if there is one.
  const docs = await writeClient.fetch<Record<string, unknown>[]>(
    `*[_type == "tourPackage" && _id in [$id, "drafts." + $id] && agency._ref == $agencyId]{
      ..., "images": images[defined(asset)]{ "id": asset._ref, "url": asset->url }
    }`,
    { id, agencyId: agency._id }
  );
  const published = docs.find((d) => d._id === id);
  const doc = docs.find((d) => d._id === `drafts.${id}`) ?? published;
  if (!doc) notFound();

  return (
    <div className="space-y-6">
      <div>
        <Link href="/partner/packages" className="text-sm text-gray-500 hover:text-gray-900">← Your packages</Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">Edit package</h1>
        {doc.status === "rejected" && typeof doc.reviewNote === "string" && (
          <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800"><strong>What to change:</strong> {doc.reviewNote}</p>
        )}
      </div>
      <PackageForm id={id} initial={packageToFormValues(doc)} isLive={Boolean(published)} />
    </div>
  );
}
