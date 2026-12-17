import Link from "next/link";
import { EMPTY_PACKAGE, PackageForm } from "@/components/partner/PackageForm";
import { requirePartner } from "@/lib/server/partner-auth";

export default async function NewPackagePage() {
  await requirePartner();
  return (
    <div className="space-y-6">
      <div>
        <Link href="/partner/packages" className="text-sm text-gray-500 hover:text-gray-900">← Your packages</Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">Add a package</h1>
        <p className="text-sm text-gray-600">Fields marked * are required. Give real prices and hotels so travellers can compare.</p>
      </div>
      <PackageForm initial={EMPTY_PACKAGE} />
    </div>
  );
}
