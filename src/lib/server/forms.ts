import { createHash } from "node:crypto";
import { createClient } from "@sanity/client";

/**
 * Shared helpers for the public form routes (/api/inquiry,
 * /api/agency-application). Server-side only: SANITY_API_TOKEN must never
 * reach the browser.
 */

export const writeClient = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "46z29k3b",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion: "2023-08-01",
  token: process.env.SANITY_API_TOKEN,
  useCdn: false,
});

/** Trimmed string, cut to `max` characters; "" for non-strings. */
export function str(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** True for "+92 300 1234567"-style numbers with 7 to 15 digits. */
export function isPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return /^[+\d\s()-]+$/.test(value) && digits.length >= 7 && digits.length <= 15;
}

/** Salted hash of the sender IP, stored only for rate limiting. */
export function senderHash(request: Request): string {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  const salt = process.env.INQUIRY_HASH_SALT || process.env.SANITY_API_TOKEN?.slice(-16) || "the-halal-explorer";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Label/value rows as an HTML table, skipping empty values. */
export function htmlRows(rows: [string, string | undefined][]): string {
  return `<table cellpadding="6" style="border-collapse:collapse">${rows
    .filter((r): r is [string, string] => Boolean(r[1]))
    .map(([k, v]) => `<tr><td style="color:#555"><strong>${k}</strong></td><td>${escapeHtml(v).replace(/\n/g, "<br>")}</td></tr>`)
    .join("")}</table>`;
}

export function textRows(rows: [string, string | undefined][]): string {
  return rows
    .filter((r): r is [string, string] => Boolean(r[1]))
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");
}

interface Email {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

/**
 * Sends through Resend. Returns false (and logs) when RESEND_API_KEY or
 * INQUIRY_FROM_EMAIL is missing, so callers can still save the record.
 */
export async function sendEmail({ to, subject, html, text, replyTo }: Email): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.INQUIRY_FROM_EMAIL;
  if (!apiKey || !from) {
    console.warn(`[email] Not sent ("${subject}"): RESEND_API_KEY or INQUIRY_FROM_EMAIL is missing.`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], reply_to: replyTo, subject, html, text }),
    });
    if (!res.ok) console.error("[email] Resend error", res.status, await res.text());
    return res.ok;
  } catch (error) {
    console.error("[email] Resend request failed", error);
    return false;
  }
}
