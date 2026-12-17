import { randomBytes, randomUUID } from "node:crypto";
import { str, writeClient } from "@/lib/server/forms";
import {
  DEPARTURE_CITIES,
  PACKAGE_INCLUDES,
  PILGRIMAGE,
  SUITABLE_FOR,
  isPackageCategory,
  type PackageCategory,
} from "@/lib/packages-format";

/**
 * Agency-submitted packages. Agencies never write to the published document:
 * every save goes to the Sanity draft (drafts.<id>), and we publish it in
 * Studio after review. New packages start as "pending"; edits keep the
 * current status, so publishing an edit of a live package keeps it live.
 * Only pausing and resuming change the published document directly.
 */

export const MAX_IMAGES = 6;

export interface PackageInput {
  title: string;
  category: PackageCategory;
  summary?: string;
  destinations: string[];
  country: string;
  departureCity: string;
  days: number;
  nights: number;
  months: string[];
  departureDates: string[];
  hotels: { city: string; name: string; stars?: number; nights?: number; distanceMeters?: number }[];
  itinerary: { title: string; description?: string }[];
  suitableFor: string[];
  currency: "PKR" | "USD";
  priceBasis: "per-person" | "per-group";
  prices: { label: string; amount: number }[];
  includes: string[];
  notes?: string;
  images: string[]; // Sanity image asset ids
  validUntil?: string;
}

type Result = { ok: true; data: PackageInput } | { ok: false; error: string };

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ASSET_RE = /^image-[a-f0-9]+-\d+x\d+-(jpg|png|webp)$/;

function arr(value: unknown, max: number): unknown[] {
  return Array.isArray(value) ? value.slice(0, max) : [];
}

function int(value: unknown, min: number, max: number): number | undefined {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  return Number.isInteger(n) && n >= min && n <= max ? n : undefined;
}

function strings(value: unknown, maxItems: number, maxLength: number): string[] {
  return [...new Set(arr(value, maxItems).map((v) => str(v, maxLength)).filter(Boolean))];
}

export function validatePackage(body: Record<string, unknown>): Result {
  const category = str(body.category, 30);
  if (!isPackageCategory(category)) return { ok: false, error: "Choose the type of package." };
  const pilgrimage = PILGRIMAGE.includes(category);

  const title = str(body.title, 90);
  if (title.length < 5) return { ok: false, error: "Please give the package a title (at least 5 characters)." };

  const destinations = strings(body.destinations, 20, 60);
  if (!destinations.length) return { ok: false, error: "Add at least one place visited." };
  const country = str(body.country, 60);
  if (country.length < 2) return { ok: false, error: "Please enter the destination country." };
  const departureCity = str(body.departureCity, 30);
  if (!(DEPARTURE_CITIES as readonly string[]).includes(departureCity)) return { ok: false, error: "Choose a departure city." };

  const days = int(body.days, 1, 60);
  const nights = int(body.nights, 0, 60);
  if (days === undefined) return { ok: false, error: "Days must be a whole number from 1 to 60." };
  if (nights === undefined) return { ok: false, error: "Nights must be a whole number from 0 to 60." };
  if (nights > days) return { ok: false, error: "Nights can't be more than days." };

  const months = strings(body.months, 24, 7).filter((m) => MONTH_RE.test(m)).sort();
  const departureDates = strings(body.departureDates, 40, 10).filter((d) => DATE_RE.test(d) && !Number.isNaN(Date.parse(d))).sort();

  const hotels: PackageInput["hotels"] = [];
  for (const raw of arr(body.hotels, 10)) {
    const h = (raw ?? {}) as Record<string, unknown>;
    const hotel = {
      city: str(h.city, 60),
      name: str(h.name, 100),
      stars: int(h.stars, 1, 5),
      nights: int(h.nights, 0, 60),
      distanceMeters: pilgrimage ? int(h.distanceMeters, 0, 50000) : undefined,
    };
    if (!hotel.city && !hotel.name) continue;
    if (!hotel.city || !hotel.name) return { ok: false, error: "Each hotel needs a city and a hotel name." };
    hotels.push(hotel);
  }
  if (pilgrimage && !hotels.length) return { ok: false, error: "Add the Makkah and Madinah hotels." };

  const itinerary: PackageInput["itinerary"] = [];
  for (const raw of arr(body.itinerary, 60)) {
    const d = (raw ?? {}) as Record<string, unknown>;
    const day = { title: str(d.title, 100), description: str(d.description, 800) || undefined };
    if (!day.title && !day.description) continue;
    if (!day.title) return { ok: false, error: "Each itinerary day needs a title." };
    itinerary.push(day);
  }

  const currency = str(body.currency, 3);
  if (currency !== "PKR" && currency !== "USD") return { ok: false, error: "Choose PKR or USD." };
  const priceBasis = str(body.priceBasis, 12);
  if (priceBasis !== "per-person" && priceBasis !== "per-group") return { ok: false, error: "Choose how prices are quoted." };

  const prices: PackageInput["prices"] = [];
  for (const raw of arr(body.prices, 10)) {
    const p = (raw ?? {}) as Record<string, unknown>;
    const label = str(p.label, 80);
    const amount = typeof p.amount === "number" ? p.amount : Number(p.amount);
    if (!label && (p.amount === "" || p.amount === undefined)) continue;
    if (!label || !Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: "Each price option needs a name and an amount above zero." };
    }
    prices.push({ label, amount: Math.round(amount) });
  }
  if (!prices.length) return { ok: false, error: "Add at least one price option." };

  const images = strings(body.images, MAX_IMAGES, 120).filter((id) => ASSET_RE.test(id));
  const validUntil = str(body.validUntil, 10);

  return {
    ok: true,
    data: {
      title,
      category,
      summary: str(body.summary, 400) || undefined,
      destinations,
      country,
      departureCity,
      days,
      nights,
      months,
      departureDates,
      hotels,
      itinerary,
      suitableFor: strings(body.suitableFor, 5, 20).filter((s) => s in SUITABLE_FOR),
      currency,
      priceBasis,
      prices,
      includes: strings(body.includes, 20, 40).filter((i) => (PACKAGE_INCLUDES as readonly string[]).includes(i)),
      notes: str(body.notes, 1500) || undefined,
      images,
      validUntil: DATE_RE.test(validUntil) ? validUntil : undefined,
    },
  };
}

const key = () => randomBytes(6).toString("hex");

/** Sanity fields for a package, with _keys for array items. Optional fields are null so a save can clear them. */
function toFields(input: PackageInput) {
  return {
    title: input.title,
    category: input.category,
    summary: input.summary ?? null,
    destinations: input.destinations,
    country: input.country,
    departureCity: input.departureCity,
    days: input.days,
    nights: input.nights,
    months: input.months,
    departureDates: input.departureDates,
    hotels: input.hotels.map((h) => ({ _type: "packageHotel", _key: key(), ...h })),
    itinerary: input.itinerary.map((d) => ({ _type: "itineraryDay", _key: key(), ...d })),
    suitableFor: input.suitableFor,
    currency: input.currency,
    priceBasis: input.priceBasis,
    prices: input.prices.map((p) => ({ _type: "priceOption", _key: key(), ...p })),
    includes: input.includes,
    notes: input.notes ?? null,
    images: input.images.map((id) => ({ _type: "image", _key: key(), asset: { _type: "reference", _ref: id } })),
    validUntil: input.validUntil ?? null,
  };
}

function withoutNulls<T extends Record<string, unknown>>(fields: T) {
  return Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== null));
}

function slugify(title: string): string {
  return (
    title
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 70) || "package"
  );
}

async function uniqueSlug(title: string): Promise<string> {
  const base = slugify(title);
  const taken = await writeClient.fetch<number>(`count(*[_type == "tourPackage" && slug.current == $slug])`, { slug: base });
  return taken ? `${base}-${randomBytes(2).toString("hex")}` : base;
}

/** Creates a new package as a draft waiting for review. Returns its published id. */
export async function createPackage(agencyId: string, input: PackageInput): Promise<string> {
  const id = randomUUID();
  await writeClient.create({
    _id: `drafts.${id}`,
    _type: "tourPackage",
    ...withoutNulls(toFields(input)),
    slug: { _type: "slug", current: await uniqueSlug(input.title) },
    agency: { _type: "reference", _ref: agencyId },
    status: "pending",
    isActive: true,
    isFeatured: false,
    submittedByAgencyAt: new Date().toISOString(),
  });
  return id;
}

interface OwnedPackage {
  published: Record<string, unknown> | null;
  draft: Record<string, unknown> | null;
}

/** The published and draft versions of a package, only if it belongs to the agency. */
export async function getOwnedPackage(agencyId: string, id: string): Promise<OwnedPackage | null> {
  if (!/^[a-zA-Z0-9._-]+$/.test(id) || id.startsWith("drafts.")) return null;
  const docs = await writeClient.fetch<Record<string, unknown>[]>(
    `*[_type == "tourPackage" && _id in [$id, "drafts." + $id] && agency._ref == $agencyId]`,
    { id, agencyId }
  );
  if (!docs.length) return null;
  return {
    published: docs.find((d) => d._id === id) ?? null,
    draft: docs.find((d) => d._id === `drafts.${id}`) ?? null,
  };
}

/** Saves an edit to the draft. A rejected package goes back to "pending". */
export async function updatePackage(agencyId: string, id: string, input: PackageInput): Promise<boolean> {
  const owned = await getOwnedPackage(agencyId, id);
  if (!owned) return false;
  const base = owned.draft ?? owned.published!;
  const status = base.status === "approved" ? "approved" : "pending";
  const fields = toFields(input);
  const unset = Object.entries(fields).filter(([, v]) => v === null).map(([k]) => k);

  const draftId = `drafts.${id}`;
  const tx = writeClient.transaction();
  if (!owned.draft) {
    // Start the draft from the published document, so fields we don't edit here
    // (featured, review notes...) are kept.
    const { _rev, _updatedAt, _createdAt, ...rest } = owned.published!;
    void _rev;
    void _updatedAt;
    void _createdAt;
    tx.createIfNotExists({ ...(rest as { _type: string }), _id: draftId });
  }
  tx.patch(draftId, (p) =>
    p
      .set({ ...withoutNulls(fields), status, agency: { _type: "reference", _ref: agencyId }, submittedByAgencyAt: new Date().toISOString() })
      .unset(unset.length ? [...unset, "reviewNote"] : ["reviewNote"])
  );
  await tx.commit();
  return true;
}

/** Pauses or resumes a package on the live site (and in its draft, if any). */
export async function setPackageActive(agencyId: string, id: string, active: boolean): Promise<boolean> {
  const owned = await getOwnedPackage(agencyId, id);
  if (!owned) return false;
  const tx = writeClient.transaction();
  if (owned.published) tx.patch(id, (p) => p.set({ isActive: active }));
  if (owned.draft) tx.patch(`drafts.${id}`, (p) => p.set({ isActive: active }));
  await tx.commit();
  return true;
}

export interface PartnerPackageRow {
  id: string;
  title: string;
  slug?: string;
  category: string;
  status?: string;
  reviewNote?: string;
  isActive: boolean;
  validUntil?: string;
  isPublished: boolean;
  hasDraft: boolean;
  updatedAt: string;
}

/** All of an agency's packages, merging each published document with its draft. */
export async function listAgencyPackages(agencyId: string): Promise<PartnerPackageRow[]> {
  const docs = await writeClient.fetch<
    { _id: string; _updatedAt: string; title: string; slug?: string; category: string; status?: string; reviewNote?: string; isActive?: boolean; validUntil?: string }[]
  >(
    `*[_type == "tourPackage" && agency._ref == $agencyId]{_id, _updatedAt, title, "slug": slug.current, category, status, reviewNote, isActive, validUntil}`,
    { agencyId }
  );
  const rows = new Map<string, PartnerPackageRow>();
  for (const doc of docs) {
    const isDraft = doc._id.startsWith("drafts.");
    const id = isDraft ? doc._id.slice(7) : doc._id;
    const row = rows.get(id);
    const fromDoc = {
      id,
      title: doc.title,
      slug: doc.slug,
      category: doc.category,
      status: doc.status,
      reviewNote: doc.reviewNote,
      isActive: doc.isActive !== false,
      validUntil: doc.validUntil,
      updatedAt: doc._updatedAt,
    };
    if (!row) {
      rows.set(id, { ...fromDoc, isPublished: !isDraft, hasDraft: isDraft });
    } else if (isDraft) {
      // Show the agency its latest version, but keep the live flags.
      rows.set(id, { ...fromDoc, isPublished: row.isPublished, hasDraft: true });
    } else {
      row.isPublished = true;
    }
  }
  return [...rows.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
