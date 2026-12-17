import { writeClient } from "@/lib/server/forms";

export interface PartnerInquiry {
  _id: string;
  name: string;
  phone?: string;
  email?: string;
  travellers?: number;
  preferredMonth?: string;
  message?: string;
  status: string;
  createdAt: string;
  packageTitle?: string;
  packageSlug?: string;
}

/** An agency's latest inquiries, newest first. */
export function listAgencyInquiries(agencyId: string, limit = 200): Promise<PartnerInquiry[]> {
  return writeClient.fetch<PartnerInquiry[]>(
    `*[_type == "inquiry" && agency._ref == $agencyId] | order(createdAt desc)[0...$limit]{
      _id, name, phone, email, travellers, preferredMonth, message, "status": coalesce(status, "new"), createdAt,
      "packageTitle": package->title, "packageSlug": package->slug.current
    }`,
    { agencyId, limit }
  );
}
