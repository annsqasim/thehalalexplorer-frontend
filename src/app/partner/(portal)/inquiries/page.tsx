import Link from "next/link";
import { InquiryStatusSelect } from "@/components/partner/InquiryStatusSelect";
import { formatMonth, whatsappLink } from "@/lib/packages-format";
import { requirePartner } from "@/lib/server/partner-auth";
import { listAgencyInquiries } from "@/lib/server/partner-inquiries";

/** wa.me needs the country code; Pakistani numbers are often typed as 03xx… */
function waNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^00/, "");
  return digits.length === 11 && digits.startsWith("03") ? `92${digits.slice(1)}` : digits;
}

export default async function PartnerInquiries() {
  const agency = await requirePartner();
  const inquiries = await listAgencyInquiries(agency._id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Inquiries</h1>
        <p className="text-sm text-gray-600">Every inquiry is also emailed to you. Mark each one so you can keep track of follow-ups.</p>
      </div>
      {inquiries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center text-gray-600">
          No inquiries yet. They appear here once travellers contact you about a live package.
        </div>
      ) : (
        <ul className="space-y-4">
          {inquiries.map((q) => (
            <li key={q._id} className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-gray-900">{q.name}</p>
                  <p className="text-xs text-gray-500">
                    {new Date(q.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                    {q.packageTitle && (
                      <>
                        {" · "}
                        {q.packageSlug ? <Link href={`/packages/${q.packageSlug}`} className="underline">{q.packageTitle}</Link> : q.packageTitle}
                      </>
                    )}
                  </p>
                </div>
                <InquiryStatusSelect id={q._id} status={q.status} />
              </div>
              <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                {q.phone && (
                  <div>
                    <dt className="inline text-gray-500">Phone: </dt>
                    <dd className="inline">
                      <a href={`tel:${q.phone}`} className="text-gray-900 underline">{q.phone}</a>{" "}
                      <a href={whatsappLink(waNumber(q.phone), `Assalamu alaikum ${q.name}, thank you for your inquiry about ${q.packageTitle ?? "our package"} on The Halal Explorer.`)} target="_blank" rel="noopener noreferrer" className="text-[#1D6A5B] underline">WhatsApp</a>
                    </dd>
                  </div>
                )}
                {q.email && (
                  <div>
                    <dt className="inline text-gray-500">Email: </dt>
                    <dd className="inline"><a href={`mailto:${q.email}`} className="text-gray-900 underline">{q.email}</a></dd>
                  </div>
                )}
                {q.travellers && (
                  <div><dt className="inline text-gray-500">Travellers: </dt><dd className="inline text-gray-900">{q.travellers}</dd></div>
                )}
                {q.preferredMonth && (
                  <div><dt className="inline text-gray-500">When: </dt><dd className="inline text-gray-900">{/^\d{4}-\d{2}$/.test(q.preferredMonth) ? formatMonth(q.preferredMonth) : q.preferredMonth}</dd></div>
                )}
              </dl>
              {q.message && <p className="mt-3 whitespace-pre-line rounded-lg bg-gray-50 p-3 text-sm text-gray-700">{q.message}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
