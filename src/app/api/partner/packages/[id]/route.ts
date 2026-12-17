import { NextResponse } from "next/server";
import { getPartner } from "@/lib/server/partner-auth";
import { notifyPackageSubmitted } from "@/lib/server/partner-notify";
import { setPackageActive, updatePackage, validatePackage } from "@/lib/server/partner-packages";

// PUT: save changes to the agency's draft for review.
// PATCH {active}: pause or resume the package on the site straight away.

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export async function PUT(request: Request, { params }: Context) {
  const agency = await getPartner();
  if (!agency) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  const { id } = await params;
  const body = await readBody(request);
  if (!body) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const result = validatePackage(body);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });

  if (!(await updatePackage(agency._id, id, result.data))) {
    return NextResponse.json({ error: "Package not found." }, { status: 404 });
  }
  await notifyPackageSubmitted(agency, id, result.data, false);
  return NextResponse.json({ ok: true, id });
}

export async function PATCH(request: Request, { params }: Context) {
  const agency = await getPartner();
  if (!agency) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  const { id } = await params;
  const body = await readBody(request);
  if (!body || typeof body.active !== "boolean") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  if (!(await setPackageActive(agency._id, id, body.active))) {
    return NextResponse.json({ error: "Package not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
