import { NextResponse } from "next/server";
import { writeClient } from "@/lib/server/forms";
import { isInquiryStatus } from "@/lib/partner-format";
import { getPartner } from "@/lib/server/partner-auth";

// PATCH /api/partner/inquiries/[id] {status}: the agency tracks a lead.

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const agency = await getPartner();
  if (!agency) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { status?: string } | null;
  const status = body?.status;
  if (!isInquiryStatus(status)) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }
  const owned = await writeClient.fetch<number>(`count(*[_type == "inquiry" && _id == $id && agency._ref == $agency])`, {
    id,
    agency: agency._id,
  });
  if (!owned) return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
  await writeClient.patch(id).set({ status }).commit();
  return NextResponse.json({ ok: true });
}
