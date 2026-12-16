import { createHmac, timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Called by a Sanity webhook when a document is published, changed or deleted,
 * so pages can keep long ISR intervals and still update straight away.
 *
 * Sanity webhook settings:
 *   URL:        https://www.thehalalexplorer.com/api/revalidate
 *   Trigger on: Create, Update, Delete
 *   Filter:     _type in ["destination", "blog", "tourPackage", "agency", "flightRoute", "homepage"]
 *   Projection: {_type, "slug": slug.current}
 *   Secret:     the value of SANITY_REVALIDATE_SECRET
 */

// Generous, in case a retried delivery keeps its original timestamp.
const MAX_AGE_SECONDS = 60 * 60;

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// Sanity signs the body: header "t=<ms timestamp>,v1=<base64url HMAC-SHA256 of `${t}.${body}`>".
function validSignature(header: string | null, body: string, secret: string) {
  if (!header) return false;
  const parts = Object.fromEntries(
    header.split(",").map((part) => {
      const i = part.indexOf("=");
      return [part.slice(0, i).trim(), part.slice(i + 1).trim()];
    }),
  );
  const timestamp = Number(parts.t);
  if (!parts.v1 || !Number.isFinite(timestamp)) return false;
  if (Math.abs(Date.now() - timestamp) > MAX_AGE_SECONDS * 1000) return false;
  const expected = createHmac("sha256", secret).update(`${parts.t}.${body}`).digest("base64url");
  return safeEqual(parts.v1, expected);
}

type Payload = { _type?: string; slug?: string | null };

function pathsFor({ _type, slug }: Payload): { paths: string[]; tags: string[] } {
  switch (_type) {
    case "destination":
      return { paths: ["/", "/destinations", ...(slug ? [`/destinations/${slug}`] : [])], tags: [] };
    case "blog":
      return { paths: ["/", "/blog", ...(slug ? [`/blog/${slug}`] : [])], tags: [] };
    case "tourPackage":
      return {
        paths: ["/packages", "/umrah", ...(slug ? [`/packages/${slug}`] : [])],
        tags: ["tourPackage"],
      };
    case "agency":
      // An agency's name and verification show on every one of its packages.
      return { paths: ["/packages", "/umrah", ...(slug ? [`/agencies/${slug}`] : [])], tags: ["tourPackage"] };
    case "flightRoute":
      return { paths: ["/flights", ...(slug ? [`/flights/${slug}`] : [])], tags: ["flightRoute"] };
    case "homepage":
      return { paths: ["/"], tags: [] };
    default:
      return { paths: [], tags: [] };
  }
}

export async function POST(request: Request) {
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Revalidation is not configured" }, { status: 500 });
  }

  const body = await request.text();
  if (!validSignature(request.headers.get("sanity-webhook-signature"), body, secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: Payload;
  try {
    payload = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { paths, tags } = pathsFor(payload);
  for (const tag of tags) revalidateTag(tag);
  for (const path of paths) revalidatePath(path);
  // The sitemap lists every destination, post, package and route.
  if (paths.length) revalidatePath("/sitemap.xml");

  return NextResponse.json({ revalidated: true, type: payload._type ?? null, paths, tags });
}
