"use client";

import { useState } from "react";
import { INQUIRY_STATUSES } from "@/lib/partner-format";

export function InquiryStatusSelect({ id, status }: { id: string; status: string }) {
  const [value, setValue] = useState(status === "new" ? "sent" : status);
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");

  async function change(next: string) {
    const previous = value;
    setValue(next);
    setState("saving");
    const res = await fetch(`/api/partner/inquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) {
      setState("idle");
    } else {
      setValue(previous);
      setState("error");
    }
  }

  return (
    <div className="flex items-center gap-2">
      <label className="sr-only" htmlFor={`status-${id}`}>Status</label>
      <select
        id={`status-${id}`}
        value={value}
        disabled={state === "saving"}
        onChange={(e) => change(e.target.value)}
        className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm text-gray-900 focus:border-[#1D6A5B] focus:outline-none focus:ring-2 focus:ring-[#1D6A5B]/20"
      >
        {INQUIRY_STATUSES.map((s) => (
          <option key={s.value} value={s.value}>{s.label}</option>
        ))}
      </select>
      {state === "error" && <span className="text-xs text-red-600">Not saved</span>}
    </div>
  );
}
