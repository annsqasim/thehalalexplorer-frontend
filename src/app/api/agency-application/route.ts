import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { SITE_URL } from "@/lib/constants/site";
import { PILGRIMAGE, categoryInfo, isPackageCategory, type PackageCategory } from "@/lib/packages-format";
import { EMAIL_RE, htmlRows, isPhone, sendEmail, senderHash, str, textRows, writeClient } from "@/lib/server/forms";

// POST /api/agency-application: a travel agency applies to list packages.
// Creates an inactive, unverified agency with applicationStatus "pending";
// we review it in Sanity Studio. Spec: docs/packages-marketplace.md.

export const dynamic = "force-dynamic";

const RATE_LIMIT = 3; // applications per sender per day
const COUNTRIES = ["Pakistan", "Singapore", "UAE", "UK", "Other"];

interface Application {
  name: string;
  city: string;
  country: string;
  services: PackageCategory[];
  contactName: string;
  phone: string;
  email: string;
  whatsapp?: string;
  website?: string;
  registrationNumber: string;
  saudiPartner?: string;
  about?: string;
  message?: string;
}

type Validated = { ok: true; data: Application; honeypot: boolean } | { ok: false; error: string };

function validate(body: Record<string, unknown>): Validated {
  const services = Array.isArray(body.services)
    ? [...new Set(body.services.filter((s): s is PackageCategory => typeof s === "string" && isPackageCategory(s)))]
    : [];
  const data: Application = {
    name: str(body.name, 100),
    city: str(body.city, 60),
    country: COUNTRIES.includes(str(body.country, 20)) ? str(body.country, 20) : "Other",
    services,
    contactName: str(body.contactName, 80),
    phone: str(body.phone, 25),
    email: str(body.email, 120).toLowerCase(),
    whatsapp: str(body.whatsapp, 25).replace(/\D/g, "") || undefined,
    website: str(body.website, 200) || undefined,
    registrationNumber: str(body.registrationNumber, 80),
    saudiPartner: str(body.saudiPartner, 120) || undefined,
    about: str(body.about, 800) || undefined,
    message: str(body.message, 1000) || undefined,
  };

  if (data.name.length < 2) return { ok: false, error: "Please enter your agency's name." };
  if (data.city.length < 2) return { ok: false, error: "Please enter your city." };
  if (services.length === 0) return { ok: false, error: "Choose at least one type of package you offer." };
  if (data.contactName.length < 2) return { ok: false, error: "Please enter a contact person." };
  if (!isPhone(data.phone)) return { ok: false, error: "Please enter a valid phone number, including the country code." };
  if (!EMAIL_RE.test(data.email)) return { ok: false, error: "Please enter a valid email address." };
  if (data.whatsapp && (data.whatsapp.length < 8 || data.whatsapp.length > 15)) {
    return { ok: false, error: "Please enter a valid WhatsApp number, including the country code." };
  }
  if (data.website) {
    const withScheme = /^https?:\/\//i.test(data.website) ? data.website : `https://${data.website}`;
    try {
      const url = new URL(withScheme);
      if (!url.hostname.includes(".")) throw new Error("no TLD");
      data.website = url.toString();
    } catch {
      return { ok: false, error: "Please enter a valid website, or leave it empty." };
    }
  }
  if (data.registrationNumber.length < 3) {
    return { ok: false, error: "Please enter your government or tourism licence number." };
  }
  if (services.some((s) => PILGRIMAGE.includes(s)) && !data.saudiPartner) {
    return { ok: false, error: "For Umrah or Hajj, please name your Saudi Umrah partner company." };
  }
  if (body.terms !== true) return { ok: false, error: "Please confirm that your details are correct." };

  // Honeypot field: real users never see or fill it.
  return { ok: true, data, honeypot: Boolean(str(body.company_url, 200)) };
}

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "agency"
  );
}

async function uniqueSlug(name: string): Promise<string> {
  const base = slugify(name);
  const taken = await writeClient.fetch<number>(`count(*[_type == "agency" && slug.current == $slug])`, { slug: base });
  // "join" is the signup page's own URL.
  return taken || base === "join" ? `${base}-${randomBytes(2).toString("hex")}` : base;
}

async function notifyOwner(id: string, app: Application): Promise<void> {
  const to = process.env.AGENCY_APPLICATIONS_EMAIL;
  if (!to) {
    console.warn("[agency-application] AGENCY_APPLICATIONS_EMAIL is not set; no notification sent.");
    return;
  }
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "46z29k3b";
  const studio = process.env.SANITY_STUDIO_URL;
  const rows: [string, string | undefined][] = [
    ["Agency", app.name],
    ["City", `${app.city}, ${app.country}`],
    ["Offers", app.services.map((s) => categoryInfo(s)?.label ?? s).join(", ")],
    ["Contact", app.contactName],
    ["Phone", app.phone],
    ["Email", app.email],
    ["WhatsApp", app.whatsapp],
    ["Website", app.website],
    ["Licence", app.registrationNumber],
    ["Saudi partner", app.saudiPartner],
    ["About", app.about],
    ["Message", app.message],
  ];
  const review = studio ? `${studio.replace(/\/$/, "")}/intent/edit/id=${id};type=agency` : `Sanity project ${projectId}, agency ${id}`;
  await sendEmail({
    to,
    replyTo: app.email,
    subject: `New agency application: ${app.name}`,
    html: `<p>A new agency applied to list packages on ${SITE_URL}.</p>${htmlRows(rows)}<p>Review it: ${review}</p>`,
    text: `A new agency applied to list packages.\n\n${textRows(rows)}\n\nReview it: ${review}`,
  });
}

export async function POST(request: Request) {
  if (!process.env.SANITY_API_TOKEN) {
    console.error("[agency-application] SANITY_API_TOKEN is not set");
    return NextResponse.json({ error: "Applications are unavailable right now. Please use our contact page." }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const result = validate(body);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  // Bots fill every field. Pretend success so they don't retry.
  if (result.honeypot) return NextResponse.json({ ok: true });
  const app = result.data;

  const ipHash = senderHash(request);
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const [recent, existing] = await Promise.all([
    writeClient.fetch<number>(`count(*[_type == "agency" && ipHash == $ipHash && appliedAt > $since])`, { ipHash, since: dayAgo }),
    writeClient.fetch<number>(`count(*[_type == "agency" && lower(email) == $email])`, { email: app.email }),
  ]);
  if (recent >= RATE_LIMIT) {
    return NextResponse.json({ error: "Too many applications from this connection. Please try again tomorrow." }, { status: 429 });
  }
  if (existing > 0) {
    return NextResponse.json(
      { error: "An agency with this email has already applied. We'll be in touch, or contact us if you need to change something." },
      { status: 409 }
    );
  }

  const doc = await writeClient.create({
    _type: "agency",
    name: app.name,
    slug: { _type: "slug", current: await uniqueSlug(app.name) },
    city: app.city,
    country: app.country,
    services: app.services,
    email: app.email,
    whatsapp: app.whatsapp,
    website: app.website,
    contactName: app.contactName,
    contactPhone: app.phone,
    registrationNumber: app.registrationNumber,
    saudiPartner: app.saudiPartner,
    about: app.about,
    applicationNotes: app.message,
    applicationStatus: "pending",
    appliedAt: new Date().toISOString(),
    // Hidden from the site until we verify the licence and switch these on.
    isVerified: false,
    isActive: false,
    plan: "free-trial",
    ipHash,
  });

  await notifyOwner(doc._id, app);
  return NextResponse.json({ ok: true });
}
