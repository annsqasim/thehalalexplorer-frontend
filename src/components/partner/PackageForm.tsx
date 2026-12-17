"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Plus, Trash2, Upload } from "lucide-react";
import {
  DEPARTURE_CITIES,
  PACKAGE_CATEGORIES,
  PACKAGE_INCLUDES,
  PILGRIMAGE,
  SUITABLE_FOR,
  type PackageCategory,
} from "@/lib/packages-format";
import type { PackageFormValues } from "@/lib/partner-format";

const MAX_IMAGES = 6;
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

const inputClass =
  "w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 focus:border-[#1D6A5B] focus:outline-none focus:ring-2 focus:ring-[#1D6A5B]/20";
const labelClass = "mb-1 block text-sm font-medium text-gray-700";
const sectionClass = "space-y-4 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6";
const addButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-dashed border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:border-[#1D6A5B] hover:text-[#1D6A5B]";
const removeButtonClass = "rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600";

export const EMPTY_PACKAGE: PackageFormValues = {
  title: "",
  category: "umrah",
  summary: "",
  destinations: "",
  country: "",
  departureCity: "Karachi",
  days: "",
  nights: "",
  months: [],
  departureDates: "",
  hotels: [{ city: "Makkah", name: "", stars: "", nights: "", distanceMeters: "" }, { city: "Madinah", name: "", stars: "", nights: "", distanceMeters: "" }],
  itinerary: [],
  suitableFor: [],
  currency: "PKR",
  priceBasis: "per-person",
  prices: [{ label: "", amount: "" }],
  includes: [],
  notes: "",
  images: [],
  validUntil: "",
};

/** The next 18 months, as YYYY-MM values. */
function upcomingMonths(): { value: string; label: string }[] {
  const now = new Date();
  return Array.from({ length: 18 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    return { value, label: d.toLocaleDateString("en-GB", { month: "short", year: "numeric" }) };
  });
}

function toggle(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

const lines = (value: string) =>
  value
    .split(/[\n,]/)
    .map((v) => v.trim())
    .filter(Boolean);

interface Props {
  /** Set when editing an existing package. */
  id?: string;
  initial: PackageFormValues;
  /** True when the package is already live, so saving sends an update for review. */
  isLive?: boolean;
}

export function PackageForm({ id, initial, isLive }: Props) {
  const router = useRouter();
  const [values, setValues] = useState<PackageFormValues>(initial);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const pilgrimage = PILGRIMAGE.includes(values.category as PackageCategory);
  // Keep months that are already saved even if they're now in the past.
  const monthOptions = [...upcomingMonths()];
  for (const m of values.months) {
    if (!monthOptions.some((o) => o.value === m)) monthOptions.unshift({ value: m, label: m });
  }

  function set<K extends keyof PackageFormValues>(key: K, value: PackageFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  function setRow<K extends "hotels" | "itinerary" | "prices">(key: K, index: number, patch: Partial<PackageFormValues[K][number]>) {
    setValues((v) => ({
      ...v,
      [key]: (v[key] as PackageFormValues[K][number][]).map((row, i) => (i === index ? { ...row, ...patch } : row)),
    }));
  }

  function removeRow(key: "hotels" | "itinerary" | "prices", index: number) {
    setValues((v) => ({ ...v, [key]: (v[key] as unknown[]).filter((_, i) => i !== index) }));
  }

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    const room = MAX_IMAGES - values.images.length;
    const chosen = Array.from(files).slice(0, room);
    setUploading(true);
    try {
      for (const file of chosen) {
        if (file.size > MAX_UPLOAD_BYTES) throw new Error(`${file.name} is over 4 MB. Please use a smaller photo.`);
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/partner/upload", { method: "POST", body: form });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Upload failed.");
        setValues((v) => ({ ...v, images: [...v.images, { id: data.id, url: data.url }] }));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const body = {
      ...values,
      destinations: lines(values.destinations),
      departureDates: lines(values.departureDates),
      images: values.images.map((img) => img.id),
      // Drop untouched rows, such as the Makkah and Madinah rows on a holiday package.
      hotels: values.hotels
        .filter((h) => h.name.trim())
        .map((h) => (pilgrimage ? h : { ...h, distanceMeters: "" })),
    };
    try {
      const res = await fetch(id ? `/api/partner/packages/${id}` : "/api/partner/packages", {
        method: id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        router.push("/partner/login");
        return;
      }
      if (!res.ok) throw new Error(data.error || "Could not save the package.");
      router.push(`/partner/packages?saved=${id ? "updated" : "new"}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the package.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <section className={sectionClass}>
        <h2 className="text-lg font-semibold text-gray-900">The basics</h2>
        <div>
          <label htmlFor="pkg-title" className={labelClass}>Package title *</label>
          <input id="pkg-title" required minLength={5} maxLength={90} value={values.title} onChange={(e) => set("title", e.target.value)} className={inputClass} placeholder="e.g. 15-day economy Umrah package from Karachi" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pkg-category" className={labelClass}>Type *</label>
            <select id="pkg-category" value={values.category} onChange={(e) => set("category", e.target.value)} className={inputClass}>
              {PACKAGE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pkg-departure" className={labelClass}>Departs from *</label>
            <select id="pkg-departure" value={values.departureCity} onChange={(e) => set("departureCity", e.target.value)} className={inputClass}>
              {DEPARTURE_CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="pkg-summary" className={labelClass}>Short summary</label>
          <textarea id="pkg-summary" rows={3} maxLength={400} value={values.summary} onChange={(e) => set("summary", e.target.value)} className={inputClass} placeholder="Two or three sentences travellers see first." />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pkg-country" className={labelClass}>Country *</label>
            <input id="pkg-country" required maxLength={60} value={values.country} onChange={(e) => set("country", e.target.value)} className={inputClass} placeholder="e.g. Saudi Arabia" />
          </div>
          <div>
            <label htmlFor="pkg-destinations" className={labelClass}>Places visited * <span className="font-normal text-gray-500">(comma separated)</span></label>
            <input id="pkg-destinations" required value={values.destinations} onChange={(e) => set("destinations", e.target.value)} className={inputClass} placeholder="e.g. Makkah, Madinah" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:max-w-sm">
          <div>
            <label htmlFor="pkg-days" className={labelClass}>Days *</label>
            <input id="pkg-days" type="number" required min={1} max={60} value={values.days} onChange={(e) => set("days", e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="pkg-nights" className={labelClass}>Nights *</label>
            <input id="pkg-nights" type="number" required min={0} max={60} value={values.nights} onChange={(e) => set("nights", e.target.value)} className={inputClass} />
          </div>
        </div>
      </section>

      <section className={sectionClass}>
        <h2 className="text-lg font-semibold text-gray-900">Dates</h2>
        <fieldset>
          <legend className={labelClass}>Months it runs</legend>
          <div className="flex flex-wrap gap-2">
            {monthOptions.map((m) => {
              const on = values.months.includes(m.value);
              return (
                <button
                  key={m.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set("months", toggle(values.months, m.value))}
                  className={`rounded-full border px-3 py-1 text-sm ${on ? "border-[#1D6A5B] bg-[#E8F5F1] text-[#1D6A5B]" : "border-gray-300 text-gray-700 hover:border-gray-400"}`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pkg-dates" className={labelClass}>Fixed departure dates <span className="font-normal text-gray-500">(YYYY-MM-DD, one per line)</span></label>
            <textarea id="pkg-dates" rows={3} value={values.departureDates} onChange={(e) => set("departureDates", e.target.value)} className={inputClass} placeholder={"2027-02-10\n2027-03-05"} />
          </div>
          <div>
            <label htmlFor="pkg-valid" className={labelClass}>Offer valid until</label>
            <input id="pkg-valid" type="date" value={values.validUntil} onChange={(e) => set("validUntil", e.target.value)} className={inputClass} />
            <p className="mt-1 text-xs text-gray-500">The package is hidden automatically after this date.</p>
          </div>
        </div>
      </section>

      <section className={sectionClass}>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Hotels{pilgrimage && " *"}</h2>
          {pilgrimage && <p className="text-sm text-gray-500">Add the Makkah and Madinah hotels and their walking distance to the Haram.</p>}
        </div>
        {values.hotels.map((hotel, i) => (
          <div key={i} className="grid gap-3 rounded-xl bg-gray-50 p-3 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-3">
              <label className={labelClass} htmlFor={`hotel-city-${i}`}>City</label>
              <input id={`hotel-city-${i}`} value={hotel.city} onChange={(e) => setRow("hotels", i, { city: e.target.value })} className={inputClass} />
            </div>
            <div className={pilgrimage ? "sm:col-span-4" : "sm:col-span-5"}>
              <label className={labelClass} htmlFor={`hotel-name-${i}`}>Hotel name</label>
              <input id={`hotel-name-${i}`} value={hotel.name} onChange={(e) => setRow("hotels", i, { name: e.target.value })} className={inputClass} />
            </div>
            <div className="sm:col-span-1">
              <label className={labelClass} htmlFor={`hotel-stars-${i}`}>Stars</label>
              <input id={`hotel-stars-${i}`} type="number" min={1} max={5} value={hotel.stars} onChange={(e) => setRow("hotels", i, { stars: e.target.value })} className={inputClass} />
            </div>
            <div className="sm:col-span-1">
              <label className={labelClass} htmlFor={`hotel-nights-${i}`}>Nights</label>
              <input id={`hotel-nights-${i}`} type="number" min={0} max={60} value={hotel.nights} onChange={(e) => setRow("hotels", i, { nights: e.target.value })} className={inputClass} />
            </div>
            {pilgrimage && (
              <div className="sm:col-span-2">
                <label className={labelClass} htmlFor={`hotel-distance-${i}`}>Metres to Haram</label>
                <input id={`hotel-distance-${i}`} type="number" min={0} max={50000} value={hotel.distanceMeters} onChange={(e) => setRow("hotels", i, { distanceMeters: e.target.value })} className={inputClass} />
              </div>
            )}
            <div className="sm:col-span-1">
              <button type="button" onClick={() => removeRow("hotels", i)} className={removeButtonClass} aria-label={`Remove hotel ${i + 1}`}>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
        {values.hotels.length < 10 && (
          <button type="button" className={addButtonClass} onClick={() => set("hotels", [...values.hotels, { city: "", name: "", stars: "", nights: "", distanceMeters: "" }])}>
            <Plus className="h-4 w-4" /> Add hotel
          </button>
        )}
      </section>

      <section className={sectionClass}>
        <h2 className="text-lg font-semibold text-gray-900">Day-by-day plan</h2>
        {values.itinerary.map((day, i) => (
          <div key={i} className="space-y-2 rounded-xl bg-gray-50 p-3">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className={labelClass} htmlFor={`day-title-${i}`}>Day {i + 1}</label>
                <input id={`day-title-${i}`} value={day.title} onChange={(e) => setRow("itinerary", i, { title: e.target.value })} className={inputClass} placeholder="e.g. Arrive in Jeddah, transfer to Makkah" />
              </div>
              <button type="button" onClick={() => removeRow("itinerary", i)} className={removeButtonClass} aria-label={`Remove day ${i + 1}`}>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <label className="sr-only" htmlFor={`day-desc-${i}`}>Day {i + 1} details</label>
            <textarea id={`day-desc-${i}`} rows={2} maxLength={800} value={day.description} onChange={(e) => setRow("itinerary", i, { description: e.target.value })} className={inputClass} placeholder="Details (optional)" />
          </div>
        ))}
        {values.itinerary.length < 60 && (
          <button type="button" className={addButtonClass} onClick={() => set("itinerary", [...values.itinerary, { title: "", description: "" }])}>
            <Plus className="h-4 w-4" /> Add day
          </button>
        )}
      </section>

      <section className={sectionClass}>
        <h2 className="text-lg font-semibold text-gray-900">Prices *</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pkg-currency" className={labelClass}>Currency</label>
            <select id="pkg-currency" value={values.currency} onChange={(e) => set("currency", e.target.value as PackageFormValues["currency"])} className={inputClass}>
              <option value="PKR">PKR</option>
              <option value="USD">USD</option>
            </select>
          </div>
          <div>
            <label htmlFor="pkg-basis" className={labelClass}>Prices are</label>
            <select id="pkg-basis" value={values.priceBasis} onChange={(e) => set("priceBasis", e.target.value as PackageFormValues["priceBasis"])} className={inputClass}>
              <option value="per-person">Per person</option>
              <option value="per-group">Per family / group</option>
            </select>
          </div>
        </div>
        {values.prices.map((price, i) => (
          <div key={i} className="flex items-end gap-2">
            <div className="flex-1">
              <label className={labelClass} htmlFor={`price-label-${i}`}>Option</label>
              <input id={`price-label-${i}`} value={price.label} onChange={(e) => setRow("prices", i, { label: e.target.value })} className={inputClass} placeholder="e.g. Quad sharing" />
            </div>
            <div className="w-36">
              <label className={labelClass} htmlFor={`price-amount-${i}`}>Amount ({values.currency})</label>
              <input id={`price-amount-${i}`} type="number" min={1} value={price.amount} onChange={(e) => setRow("prices", i, { amount: e.target.value })} className={inputClass} />
            </div>
            {values.prices.length > 1 && (
              <button type="button" onClick={() => removeRow("prices", i)} className={removeButtonClass} aria-label={`Remove price ${i + 1}`}>
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
        {values.prices.length < 10 && (
          <button type="button" className={addButtonClass} onClick={() => set("prices", [...values.prices, { label: "", amount: "" }])}>
            <Plus className="h-4 w-4" /> Add price option
          </button>
        )}
      </section>

      <section className={sectionClass}>
        <h2 className="text-lg font-semibold text-gray-900">What&apos;s included</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          {PACKAGE_INCLUDES.map((item) => (
            <label key={item} className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={values.includes.includes(item)} onChange={() => set("includes", toggle(values.includes, item))} className="h-4 w-4 accent-[#1D6A5B]" />
              <span className="first-letter:uppercase">{item}</span>
            </label>
          ))}
        </div>
        <fieldset>
          <legend className={labelClass}>Suitable for</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {Object.entries(SUITABLE_FOR).map(([value, label]) => (
              <label key={value} className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={values.suitableFor.includes(value)} onChange={() => set("suitableFor", toggle(values.suitableFor, value))} className="h-4 w-4 accent-[#1D6A5B]" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="pkg-notes" className={labelClass}>Terms and notes</label>
          <textarea id="pkg-notes" rows={4} maxLength={1500} value={values.notes} onChange={(e) => set("notes", e.target.value)} className={inputClass} placeholder="Exclusions, payment terms, cancellation policy…" />
        </div>
      </section>

      <section className={sectionClass}>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Photos</h2>
          <p className="text-sm text-gray-500">Up to {MAX_IMAGES} photos you own or have permission to use. JPG, PNG or WebP, under 4 MB each. The first is the cover.</p>
        </div>
        {values.images.length > 0 && (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {values.images.map((img, i) => (
              <li key={img.id} className="relative overflow-hidden rounded-xl bg-gray-100">
                <Image src={`${img.url}?w=400&h=300&fit=crop`} alt={`Photo ${i + 1}`} width={400} height={300} unoptimized className="aspect-[4/3] w-full object-cover" />
                {i === 0 && <span className="absolute left-2 top-2 rounded bg-white/90 px-2 py-0.5 text-xs font-medium text-gray-800">Cover</span>}
                <button
                  type="button"
                  onClick={() => set("images", values.images.filter((x) => x.id !== img.id))}
                  className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-gray-700 hover:text-red-600"
                  aria-label={`Remove photo ${i + 1}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {values.images.length < MAX_IMAGES && (
          <label className={`${addButtonClass} cursor-pointer ${uploading ? "pointer-events-none opacity-60" : ""}`}>
            <Upload className="h-4 w-4" />
            {uploading ? "Uploading…" : "Add photos"}
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
          </label>
        )}
      </section>

      <div className="sticky bottom-0 -mx-4 border-t border-gray-200 bg-white/95 px-4 py-4 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border">
        {error && <p role="alert" className="mb-3 text-sm text-red-600">{error}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={saving || uploading} className="rounded-lg bg-[#1D6A5B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16574A] disabled:opacity-60">
            {saving ? "Saving…" : id ? "Save and send for review" : "Submit for review"}
          </button>
          <p className="text-xs text-gray-500">
            {isLive
              ? "Your live listing stays as it is until we approve the changes."
              : "We check every package before it goes live, usually within two working days."}
          </p>
        </div>
      </div>
    </form>
  );
}
