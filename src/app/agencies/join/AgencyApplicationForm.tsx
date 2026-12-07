"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { PACKAGE_CATEGORIES, PILGRIMAGE, type PackageCategory } from "@/lib/packages-format";

const inputClass =
  "w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 focus:border-[#1D6A5B] focus:outline-none focus:ring-2 focus:ring-[#1D6A5B]/20";
const labelClass = "mb-1 block text-sm font-medium text-gray-700";

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

export function AgencyApplicationForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const [services, setServices] = useState<PackageCategory[]>([]);
  const needsSaudiPartner = services.some((s) => PILGRIMAGE.includes(s));

  function toggle(value: PackageCategory) {
    setServices((current) => (current.includes(value) ? current.filter((s) => s !== value) : [...current, value]));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (services.length === 0) {
      setError("Choose at least one type of package you offer.");
      return;
    }
    const form = new FormData(event.currentTarget);
    const get = (name: string) => String(form.get(name) ?? "");
    setState("sending");
    setError(null);
    try {
      const res = await fetch("/api/agency-application", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: get("name"),
          city: get("city"),
          country: get("country"),
          services,
          contactName: get("contactName"),
          phone: get("phone"),
          email: get("email"),
          whatsapp: get("whatsapp"),
          website: get("website"),
          registrationNumber: get("registrationNumber"),
          saudiPartner: needsSaudiPartner ? get("saudiPartner") : "",
          about: get("about"),
          message: get("message"),
          terms: form.get("terms") === "on",
          company_url: get("company_url"),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Something went wrong. Please try again.");
      setState("sent");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div className="space-y-3 rounded-xl border border-[#1D6A5B]/30 bg-[#E8F5F1] p-6" role="status">
        <p className="flex items-center gap-2 text-lg font-semibold text-[#1D6A5B]">
          <CheckCircle2 className="h-6 w-6" aria-hidden /> Application received
        </p>
        <p className="text-gray-700">
          JazakAllah khair. We'll check your licence and contact you within a few working days. Once you're approved,
          we'll set up your packages and send you inquiries from travellers.
        </p>
        <p className="text-gray-700">
          After approval, you can add our{" "}
          <a href="/partner/badge" className="font-medium text-[#1D6A5B] underline">Verified Agency badge</a> to your
          website.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      <fieldset className="space-y-4">
        <legend className="mb-2 text-lg font-bold text-gray-900">Your agency</legend>
        <Field id="app-name" label="Agency name">
          <input id="app-name" name="name" required minLength={2} maxLength={100} autoComplete="organization" className={inputClass} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="app-city" label="City">
            <input id="app-city" name="city" required minLength={2} maxLength={60} placeholder="e.g. Lahore" className={inputClass} />
          </Field>
          <Field id="app-country" label="Country">
            <select id="app-country" name="country" defaultValue="Pakistan" className={inputClass}>
              {["Pakistan", "Singapore", "UAE", "UK", "Other"].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </Field>
        </div>
        <div>
          <p className={labelClass} id="app-services-label">What do you offer?</p>
          <div role="group" aria-labelledby="app-services-label" className="grid gap-2 sm:grid-cols-2">
            {PACKAGE_CATEGORIES.map((c) => (
              <label
                key={c.value}
                className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm ${
                  services.includes(c.value) ? "border-[#1D6A5B] bg-[#E8F5F1] text-[#1D6A5B]" : "border-gray-300 text-gray-700"
                }`}
              >
                <input
                  type="checkbox"
                  checked={services.includes(c.value)}
                  onChange={() => toggle(c.value)}
                  className="h-4 w-4 accent-[#1D6A5B]"
                />
                {c.plural}
              </label>
            ))}
          </div>
        </div>
        <Field id="app-about" label="About your agency (optional)" hint="Shown on your agency page once approved.">
          <textarea id="app-about" name="about" rows={3} maxLength={800} className={inputClass} placeholder="Years in business, specialities, languages spoken…" />
        </Field>
        <Field id="app-website" label="Website (optional)">
          <input id="app-website" name="website" type="url" inputMode="url" placeholder="https://" maxLength={200} className={inputClass} />
        </Field>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 text-lg font-bold text-gray-900">Licence</legend>
        <Field
          id="app-licence"
          label="Government or tourism licence number"
          hint="In Pakistan, your DTS licence number. We check it before listing your packages."
        >
          <input id="app-licence" name="registrationNumber" required minLength={3} maxLength={80} className={inputClass} />
        </Field>
        {needsSaudiPartner && (
          <Field id="app-saudi" label="Saudi Umrah partner company" hint="Required for Umrah and Hajj packages.">
            <input id="app-saudi" name="saudiPartner" required maxLength={120} className={inputClass} />
          </Field>
        )}
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 text-lg font-bold text-gray-900">Contact</legend>
        <p className="-mt-2 text-sm text-gray-600">
          Traveller inquiries go to this email. We never show it on the site.
        </p>
        <Field id="app-contact" label="Contact person">
          <input id="app-contact" name="contactName" required minLength={2} maxLength={80} autoComplete="name" className={inputClass} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="app-email" label="Email">
            <input id="app-email" name="email" type="email" required maxLength={120} autoComplete="email" className={inputClass} />
          </Field>
          <Field id="app-phone" label="Phone (with country code)">
            <input id="app-phone" name="phone" type="tel" required placeholder="+92 300 1234567" autoComplete="tel" className={inputClass} />
          </Field>
        </div>
        <Field id="app-whatsapp" label="WhatsApp for travellers (optional)" hint="Travellers see a WhatsApp button on your packages.">
          <input id="app-whatsapp" name="whatsapp" type="tel" placeholder="+92 300 1234567" className={inputClass} />
        </Field>
        <Field id="app-message" label="Anything else? (optional)">
          <textarea id="app-message" name="message" rows={3} maxLength={1000} className={inputClass} placeholder="How many packages you'd like to list, questions for us…" />
        </Field>
      </fieldset>

      {/* Honeypot: hidden from people, filled by bots */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="app-company-url">Company URL</label>
        <input id="app-company-url" name="company_url" tabIndex={-1} autoComplete="off" />
      </div>

      <label className="flex items-start gap-2 text-sm text-gray-700">
        <input type="checkbox" name="terms" required className="mt-1 h-4 w-4 accent-[#1D6A5B]" />
        <span>
          These details are correct, and my agency is licensed to sell the packages we list. I agree to the{" "}
          <a href="/terms" className="text-[#1D6A5B] underline">terms</a>.
        </span>
      </label>

      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      <button
        type="submit"
        disabled={state === "sending"}
        className="w-full rounded-lg bg-[#1D6A5B] px-4 py-3 text-base font-semibold text-white transition hover:bg-[#16574A] disabled:opacity-60 sm:w-auto sm:px-8"
      >
        {state === "sending" ? "Sending…" : "Apply to list your packages"}
      </button>
    </form>
  );
}
