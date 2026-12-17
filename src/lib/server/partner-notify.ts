import { SITE_URL } from "@/lib/constants/site";
import { categoryInfo } from "@/lib/packages-format";
import { htmlRows, sendEmail, textRows } from "@/lib/server/forms";
import type { PartnerAgency } from "@/lib/server/partner-auth";
import type { PackageInput } from "@/lib/server/partner-packages";

/** Tells us (AGENCY_APPLICATIONS_EMAIL) that an agency submitted a package for review. */
export async function notifyPackageSubmitted(agency: PartnerAgency, id: string, input: PackageInput, isNew: boolean) {
  const to = process.env.AGENCY_APPLICATIONS_EMAIL;
  if (!to) {
    console.warn("[partner] AGENCY_APPLICATIONS_EMAIL is not set; no review notification sent.");
    return;
  }
  const studio = process.env.SANITY_STUDIO_URL;
  const review = studio
    ? `${studio.replace(/\/$/, "")}/intent/edit/id=${id};type=tourPackage`
    : `Sanity Studio, package ${id}`;
  const rows: [string, string | undefined][] = [
    ["Agency", agency.name],
    ["Package", input.title],
    ["Type", categoryInfo(input.category)?.label],
    ["Trip", `${input.days} days, ${input.nights} nights from ${input.departureCity}`],
    ["Places", input.destinations.join(", ")],
  ];
  const what = isNew ? "submitted a new package" : "changed a package";
  await sendEmail({
    to,
    subject: `Package to review: ${input.title} (${agency.name})`,
    html: `<p>${agency.name} ${what} on ${SITE_URL}. It is saved as a draft and stays off the site until you publish it.</p>${htmlRows(rows)}<p>Review it, set the status to Approved and click Publish: ${review}</p>`,
    text: `${agency.name} ${what}. It is saved as a draft and stays off the site until you publish it.\n\n${textRows(rows)}\n\nReview it, set the status to Approved and click Publish: ${review}`,
  });
}
