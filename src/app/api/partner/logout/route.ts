import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/server/partner-auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const response = NextResponse.redirect(new URL("/partner/login?signedOut=1", request.url), { status: 303 });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
