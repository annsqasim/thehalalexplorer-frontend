import { NextResponse } from "next/server";
import { writeClient } from "@/lib/server/forms";
import { getPartner } from "@/lib/server/partner-auth";

// POST /api/partner/upload: a signed-in agency uploads one package photo.

export const dynamic = "force-dynamic";

const MAX_BYTES = 4 * 1024 * 1024; // Vercel functions accept request bodies up to 4.5 MB
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function POST(request: Request) {
  const agency = await getPartner();
  if (!agency) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No photo received." }, { status: 400 });
  if (!TYPES.includes(file.type)) return NextResponse.json({ error: "Please upload a JPG, PNG or WebP photo." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Photos must be under 4 MB." }, { status: 400 });

  const asset = await writeClient.assets.upload("image", Buffer.from(await file.arrayBuffer()), {
    filename: file.name.slice(0, 100),
    contentType: file.type,
    source: { name: "agency-portal", id: agency._id },
  });
  return NextResponse.json({ ok: true, id: asset._id, url: asset.url });
}
