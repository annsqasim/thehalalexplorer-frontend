import { NextResponse } from "next/server";
import { writeClient } from "@/lib/server/forms";
import { SESSION_COOKIE, SESSION_DAYS, createToken, getPortalAgency, portalConfigured, readToken } from "@/lib/server/partner-auth";

// POST /api/partner/verify: exchange a sign-in link token for a session.
// The emailed link opens /partner/login, whose button posts here, so email
// scanners that open links can't use up the one-time token.

export const dynamic = "force-dynamic";

function back(request: Request, path: string) {
  return NextResponse.redirect(new URL(path, request.url), { status: 303 });
}

export async function POST(request: Request) {
  if (!portalConfigured()) return back(request, "/partner/login");
  const form = await request.formData();
  const login = readToken(String(form.get("token") ?? ""), "login");
  if (!login) return back(request, "/partner/login?error=expired");

  const agency = await getPortalAgency(login.a);
  if (!agency) return back(request, "/partner/login?error=expired");
  // One-time: a link issued before the last sign-in has been used already.
  if (agency.portalLastLoginAt && Date.parse(agency.portalLastLoginAt) >= login.iat) {
    return back(request, "/partner/login?error=used");
  }
  await writeClient.patch(agency._id).set({ portalLastLoginAt: new Date().toISOString() }).commit();

  const response = back(request, "/partner");
  response.cookies.set(SESSION_COOKIE, createToken("session", agency._id, SESSION_DAYS * 24 * 60 * 60 * 1000), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  return response;
}
