import { NextResponse } from "next/server";
import { SITE_URL } from "@/lib/constants/site";
import { DISCLAIMER, categoryInfo, formatMonth } from "@/lib/packages";
import { EMAIL_RE, htmlRows, isPhone, escapeHtml, sendEmail, senderHash, str, textRows, writeClient } from "@/lib/server/forms";

// POST /api/inquiry: a traveller asks an agency about a package.
// Spec: docs/packages-marketplace.md ("Inquiry flow").

export const dynamic = "force-dynamic";

const RATE_LIMIT = 5; // inquiries per sender per hour
const SOURCES = ["package-page", "calculator", "agency-page"] as const;

interface InquiryInput {
  packageSlug: string;
  name: string;
  phone: string;
  email?: string;
  travellers: number;
  preferredMonth?: string;
  message?: string;
  source: (typeof SOURCES)[number];
  consent: boolean;
  /** Honeypot: real users never fill it. */
  website?: string;
}

type Validated = { ok: true; data: InquiryInput } | { ok: false; error: string };

function validate(body: Record<string, unknown>): Validated {
  const name = str(body.name, 80);
  const phone = str(body.phone, 25);
  const email = str(body.email, 120);
  const preferredMonth = str(body.preferredMonth, 7);
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const travellers = Number(body.travellers);
  const source = SOURCES.includes(body.source as InquiryInput["source"]) ? (body.source as InquiryInput["source"]) : "package-page";

  if (!str(body.packageSlug, 120)) return { ok: false, error: "Missing package." };
  if (name.length < 2) return { ok: false, error: "Please enter your name." };
  if (!isPhone(phone)) {
    return { ok: false, error: "Please enter a valid phone number, including the country code." };
  }
  if (email && !EMAIL_RE.test(email)) return { ok: false, error: "Please enter a valid email address." };
  if (!Number.isInteger(travellers) || travellers < 1 || travellers > 20) {
    return { ok: false, error: "Travellers must be between 1 and 20." };
  }
  if (preferredMonth && !/^\d{4}-(0[1-9]|1[0-2])$/.test(preferredMonth)) return { ok: false, error: "Invalid month." };
  if (message.length > 1000) return { ok: false, error: "Please keep your message under 1,000 characters." };
  if (body.consent !== true) return { ok: false, error: "Please agree to share your details with the agency." };

  return {
    ok: true,
    data: {
      packageSlug: str(body.packageSlug, 120),
      name,
      phone,
      email: email || undefined,
      travellers,
      preferredMonth: preferredMonth || undefined,
      message: message || undefined,
      source,
      consent: true,
      website: str(body.website, 200),
    },
  };
}

interface InquiryTarget {
  _id: string;
  title: string;
  slug: string;
  category?: string;
  agency: { _id: string; name: string; email?: string };
}

async function sendAgencyEmail(target: InquiryTarget, input: InquiryInput): Promise<boolean> {
  if (!target.agency.email) {
    console.warn("[inquiry] Email not sent: the agency has no email.");
    return false;
  }
  const url = `${SITE_URL}/packages/${target.slug}`;
  const rows: [string, string | undefined][] = [
    ["Name", input.name],
    ["Phone", input.phone],
    ["Email", input.email],
    ["Travellers", String(input.travellers)],
    ["Preferred month", input.preferredMonth ? formatMonth(input.preferredMonth) : undefined],
    ["Message", input.message],
  ];
  const html = `
    <p>Assalamu alaikum ${escapeHtml(target.agency.name)},</p>
    <p>You have a new inquiry about <a href="${url}">${escapeHtml(target.title)}</a> from The Halal Explorer.</p>
    ${htmlRows(rows)}
    <p>Please contact the traveller directly${input.email ? " (reply to this email to reach them)" : ""}.</p>
    <hr><p style="color:#777;font-size:12px">${escapeHtml(DISCLAIMER)}</p>`;
  return sendEmail({
    to: target.agency.email,
    replyTo: input.email,
    subject: `New ${categoryInfo(target.category)?.label ?? "package"} inquiry: ${target.title}`,
    html,
    text: `New inquiry about "${target.title}" (${url})\n\n${textRows(rows)}\n\n${DISCLAIMER}`,
  });
}

export async function POST(request: Request) {
  if (!process.env.SANITY_API_TOKEN) {
    console.error("[inquiry] SANITY_API_TOKEN is not set");
    return NextResponse.json({ error: "Inquiries are unavailable right now. Please try WhatsApp." }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const result = validate(body);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  const input = result.data;

  // Bots fill every field. Pretend success so they don't retry.
  if (input.website) return NextResponse.json({ ok: true });

  const ipHash = senderHash(request);
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const recent = await writeClient.fetch<number>(
    `count(*[_type == "inquiry" && ipHash == $ipHash && createdAt > $since])`,
    { ipHash, since: hourAgo }
  );
  if (recent >= RATE_LIMIT) {
    return NextResponse.json({ error: "Too many inquiries. Please try again in an hour, or use WhatsApp." }, { status: 429 });
  }

  const today = new Date().toISOString().slice(0, 10);
  const target = await writeClient.fetch<InquiryTarget | null>(
    `*[_type == "tourPackage" && slug.current == $slug && !(_id in path("drafts.**"))
      && coalesce(status, "approved") == "approved" && isActive != false
      && (!defined(validUntil) || validUntil >= $today)
      && agency->isActive != false && agency->isVerified == true][0]{
      _id, title, "slug": slug.current, category, "agency": agency->{_id, name, email}
    }`,
    { slug: input.packageSlug, today }
  );
  if (!target) return NextResponse.json({ error: "This package is no longer available." }, { status: 404 });

  const doc = await writeClient.create({
    _type: "inquiry",
    package: { _type: "reference", _ref: target._id },
    agency: { _type: "reference", _ref: target.agency._id },
    category: target.category,
    name: input.name,
    phone: input.phone,
    email: input.email,
    travellers: input.travellers,
    preferredMonth: input.preferredMonth,
    message: input.message,
    source: input.source,
    status: "new",
    emailSent: false,
    ipHash,
    createdAt: new Date().toISOString(),
  });

  const emailSent = await sendAgencyEmail(target, input);
  if (emailSent) {
    await writeClient.patch(doc._id).set({ emailSent: true, status: "sent" }).commit();
  }

  return NextResponse.json({ ok: true });
}
