"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

const inputClass =
  "w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 focus:border-[#1D6A5B] focus:outline-none focus:ring-2 focus:ring-[#1D6A5B]/20";

/** Accepts a full agency URL ("…/agencies/al-noor-travels") or a bare slug. */
function toSlug(value: string): string {
  const v = value.trim().replace(/\/+$/, "");
  const fromUrl = v.match(/\/agencies\/([^/?#]+)/)?.[1];
  return (fromUrl ?? v).toLowerCase().replace(/[^a-z0-9-]/g, "");
}

export function BadgeCode({ siteUrl }: { siteUrl: string }) {
  const [input, setInput] = useState("");
  const [dark, setDark] = useState(false);
  const [copied, setCopied] = useState(false);

  const slug = toSlug(input);
  const href = slug ? `${siteUrl}/agencies/${slug}` : `${siteUrl}/packages`;
  const src = `${siteUrl}/badges/listed-on-the-halal-explorer${dark ? "-dark" : ""}.svg`;
  const code = `<a href="${href}" target="_blank" rel="noopener"><img src="${src}" alt="Verified agency on The Halal Explorer" width="240" height="64"></a>`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="badge-agency" className="mb-1 block text-sm font-medium text-gray-700">
          Your agency page address
        </label>
        <input
          id="badge-agency"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`${siteUrl}/agencies/your-agency`}
          className={inputClass}
          inputMode="url"
        />
        <p className="mt-1 text-xs text-gray-500">We sent you this link when we approved your agency.</p>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-gray-700">Style</legend>
        <div className="flex gap-3">
          {[
            { value: false, label: "Light" },
            { value: true, label: "Dark" },
          ].map((o) => (
            <label
              key={o.label}
              className={`cursor-pointer rounded-lg border px-4 py-2 text-sm ${
                dark === o.value ? "border-[#1D6A5B] bg-[#E8F5F1] text-[#1D6A5B]" : "border-gray-300 text-gray-700"
              }`}
            >
              <input type="radio" name="badge-style" className="sr-only" checked={dark === o.value} onChange={() => setDark(o.value)} />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className={`flex justify-center rounded-xl border border-gray-200 p-6 ${dark ? "bg-[#1a2733]" : "bg-[#F9FAFB]"}`}>
        <img src={src.replace(siteUrl, "")} alt="Verified agency on The Halal Explorer" width={240} height={64} />
      </div>

      <div>
        <p className="mb-1 text-sm font-medium text-gray-700">Paste this code into your website</p>
        <pre className="overflow-x-auto whitespace-pre-wrap break-all rounded-lg bg-[#0F1923] p-4 text-xs text-white">{code}</pre>
        <button
          type="button"
          onClick={copy}
          disabled={!slug}
          className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#1D6A5B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16574A] disabled:opacity-50"
        >
          {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
          {copied ? "Copied" : "Copy code"}
        </button>
        {!slug && <p className="mt-2 text-xs text-gray-500">Enter your agency page address first.</p>}
      </div>

      <p className="text-sm text-gray-600">
        On WordPress, add a <strong>Custom HTML</strong> block to your footer or About page and paste the code there.
        Please don&apos;t change the image or its wording.
      </p>
    </div>
  );
}
