import { NextResponse } from "next/server";
import { getPartner } from "@/lib/server/partner-auth";
import { notifyPackageSubmitted } from "@/lib/server/partner-notify";
import { createPackage, validatePackage } from "@/lib/server/partner-packages";
import { writeClient } from "@/lib/server/forms";

// POST /api/partner/packages: a signed-in agency submits a new package.
// It is saved as a draft with status "pending" until we publish it.

export const dynamic = "force-dynamic";

const MAX_PENDING = 20;

export async function POST(request: Request) {
  const agency = await getPartner();
  if (!agency) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const result = validatePackage(body);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });

  const pending = await writeClient.fetch<number>(
    `count(*[_type == "tourPackage" && _id in path("drafts.**") && agency._ref == $id && status == "pending"])`,
    { id: agency._id }
  );
  if (pending >= MAX_PENDING) {
    return NextResponse.json(
      { error: "You have many packages waiting for review. Please wait until we've reviewed them." },
      { status: 429 }
    );
  }

  const id = await createPackage(agency._id, result.data);
  await notifyPackageSubmitted(agency, id, result.data, true);
  return NextResponse.json({ ok: true, id });
}
