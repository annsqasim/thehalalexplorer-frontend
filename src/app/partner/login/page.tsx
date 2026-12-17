import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/partner/LoginForm";
import { getPartner, portalConfigured } from "@/lib/server/partner-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Agency sign in | The Halal Explorer",
  description: "Approved travel agencies: sign in to add and manage your packages on The Halal Explorer.",
  robots: { index: false, follow: false },
};

const ERRORS: Record<string, string> = {
  expired: "That sign-in link has expired or isn't valid. Please ask for a new one.",
  used: "That sign-in link has already been used. Please ask for a new one.",
};

type Props = { searchParams: Promise<{ token?: string; error?: string; signedOut?: string }> };

export default async function PartnerLoginPage({ searchParams }: Props) {
  const { token, error, signedOut } = await searchParams;
  if (!token && (await getPartner())) redirect("/partner");

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <h1 className="mb-2 text-3xl font-bold text-gray-900">Agency sign in</h1>
      <p className="mb-8 text-gray-600">Add and update your packages, and see the inquiries travellers send you.</p>

      {!portalConfigured() ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          The agency portal isn&apos;t open yet. Please email us your package details for now.
        </p>
      ) : token ? (
        // The emailed link lands here; the token is only used when the agency
        // presses the button, so email scanners that open links don't use it up.
        <form action="/api/partner/verify" method="post" className="space-y-4">
          <input type="hidden" name="token" value={token} />
          <p className="text-sm text-gray-700">Press continue to finish signing in.</p>
          <button type="submit" className="w-full rounded-lg bg-[#1D6A5B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#16574A]">
            Continue to the agency portal
          </button>
        </form>
      ) : (
        <>
          {error && ERRORS[error] && (
            <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{ERRORS[error]}</p>
          )}
          {signedOut && <p role="status" className="mb-4 rounded-lg bg-[#E8F5F1] p-3 text-sm text-gray-800">You&apos;re signed out.</p>}
          <LoginForm />
        </>
      )}

      <p className="mt-8 text-sm text-gray-500">
        Not listed yet? <Link href="/agencies/join" className="text-[#1D6A5B] underline">Apply to list your packages</Link>.
      </p>
    </div>
  );
}
