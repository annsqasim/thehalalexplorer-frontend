import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { writeClient } from "@/lib/server/forms";

/**
 * Sign-in for the agency portal (/partner). Approved agencies get a one-time
 * link by email; opening it sets a signed session cookie. No passwords and
 * no third-party auth service. Spec: docs/packages-marketplace.md.
 *
 * Tokens are `<base64url JSON>.<base64url HMAC-SHA256>`, signed with
 * PARTNER_SESSION_SECRET. Every request re-reads the agency from Sanity, so
 * switching an agency off in Studio signs it out straight away.
 */

export const SESSION_COOKIE = "thx_partner";
export const SESSION_DAYS = 30;
export const LOGIN_LINK_MINUTES = 20;

type Purpose = "login" | "session";
interface TokenPayload {
  p: Purpose;
  a: string; // agency _id
  iat: number; // issued at, ms
  exp: number; // expires at, ms
}

export function portalConfigured(): boolean {
  return Boolean(process.env.PARTNER_SESSION_SECRET && process.env.SANITY_API_TOKEN);
}

function secret(): string {
  const value = process.env.PARTNER_SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("PARTNER_SESSION_SECRET must be set (32+ characters)");
  return value;
}

function sign(data: string): string {
  return createHmac("sha256", secret()).update(data).digest("base64url");
}

export function createToken(purpose: Purpose, agencyId: string, lifetimeMs: number): string {
  const now = Date.now();
  const payload: TokenPayload = { p: purpose, a: agencyId, iat: now, exp: now + lifetimeMs };
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${data}.${sign(data)}`;
}

export function readToken(token: string | undefined, purpose: Purpose): TokenPayload | null {
  if (!token || !process.env.PARTNER_SESSION_SECRET) return null;
  const [data, signature] = token.split(".");
  if (!data || !signature) return null;
  const expected = Buffer.from(sign(data));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString()) as TokenPayload;
    if (payload.p !== purpose || typeof payload.a !== "string" || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export interface PartnerAgency {
  _id: string;
  name: string;
  slug?: string;
  email?: string;
  isVerified: boolean;
  services?: string[];
  portalLastLoginAt?: string;
}

/** Agencies that may use the portal: approved in Studio and not switched off. */
export const PORTAL_AGENCY = `_type == "agency" && !(_id in path("drafts.**")) && applicationStatus == "approved" && isActive != false`;

export async function getPortalAgency(id: string): Promise<PartnerAgency | null> {
  return writeClient.fetch<PartnerAgency | null>(
    `*[${PORTAL_AGENCY} && _id == $id][0]{_id, name, "slug": slug.current, email, "isVerified": isVerified == true, services, portalLastLoginAt}`,
    { id }
  );
}

/** The signed-in agency, or null. Use in server components and route handlers. */
export async function getPartner(): Promise<PartnerAgency | null> {
  if (!portalConfigured()) return null;
  const session = readToken((await cookies()).get(SESSION_COOKIE)?.value, "session");
  if (!session) return null;
  return getPortalAgency(session.a);
}

/** For portal pages: the signed-in agency, or a redirect to the sign-in page. */
export async function requirePartner(): Promise<PartnerAgency> {
  const partner = await getPartner();
  if (!partner) redirect("/partner/login");
  return partner;
}
