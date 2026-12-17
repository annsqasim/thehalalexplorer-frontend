import { NextResponse } from "next/server";
import { SITE_URL } from "@/lib/constants/site";
import { EMAIL_RE, escapeHtml, sendEmail, str, writeClient } from "@/lib/server/forms";
import { LOGIN_LINK_MINUTES, PORTAL_AGENCY, createToken, portalConfigured } from "@/lib/server/partner-auth";

// POST /api/partner/login: email a one-time sign-in link to an approved agency.
// Always answers the same way, so it can't be used to find out which emails
// belong to agencies.

export const dynamic = "force-dynamic";

const RESEND_AFTER_MS = 60 * 1000;

function baseUrl(request: Request): string {
  return process.env.VERCEL_ENV === "production" ? SITE_URL : new URL(request.url).origin;
}

export async function POST(request: Request) {
  if (!portalConfigured()) {
    return NextResponse.json({ error: "The agency portal isn't available yet. Please contact us." }, { status: 503 });
  }
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const email = str(body.email, 120).toLowerCase();
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });

  const agency = await writeClient.fetch<{ _id: string; name: string; email: string; portalLoginRequestedAt?: string } | null>(
    `*[${PORTAL_AGENCY} && lower(email) == $email][0]{_id, name, email, portalLoginRequestedAt}`,
    { email }
  );

  const recentlySent = agency?.portalLoginRequestedAt && Date.now() - Date.parse(agency.portalLoginRequestedAt) < RESEND_AFTER_MS;
  if (agency && !recentlySent) {
    await writeClient.patch(agency._id).set({ portalLoginRequestedAt: new Date().toISOString() }).commit();
    const token = createToken("login", agency._id, LOGIN_LINK_MINUTES * 60 * 1000);
    const link = `${baseUrl(request)}/partner/login?token=${encodeURIComponent(token)}`;
    const sent = await sendEmail({
      to: agency.email,
      subject: "Your sign-in link for The Halal Explorer",
      html: `<p>Assalamu alaikum,</p><p>Use this link to sign in to the agency portal for <strong>${escapeHtml(agency.name)}</strong>:</p><p><a href="${link}">Sign in to The Halal Explorer</a></p><p>The link works once and expires in ${LOGIN_LINK_MINUTES} minutes. If you didn't ask for it, you can ignore this email.</p>`,
      text: `Assalamu alaikum,\n\nUse this link to sign in to the agency portal for ${agency.name}:\n${link}\n\nThe link works once and expires in ${LOGIN_LINK_MINUTES} minutes. If you didn't ask for it, you can ignore this email.`,
    });
    if (!sent) console.error(`[partner-login] Could not email the sign-in link to agency ${agency._id}`);
  }

  return NextResponse.json({ ok: true });
}
