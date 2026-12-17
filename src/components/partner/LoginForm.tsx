"use client";

import { useState } from "react";

const inputClass =
  "w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 focus:border-[#1D6A5B] focus:outline-none focus:ring-2 focus:ring-[#1D6A5B]/20";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setState("sending");
    try {
      const res = await fetch("/api/partner/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      setState("sent");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div role="status" className="rounded-xl border border-[#1D6A5B]/20 bg-[#E8F5F1] p-5 text-sm text-gray-800">
        <p className="mb-1 font-semibold text-gray-900">Check your inbox</p>
        <p>
          If <strong>{email}</strong> belongs to an approved agency, we&apos;ve emailed you a sign-in link. It expires in 20
          minutes. Check your spam folder if it doesn&apos;t arrive.
        </p>
        <button type="button" onClick={() => setState("idle")} className="mt-3 text-[#1D6A5B] underline">
          Use a different email
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="partner-email" className="mb-1 block text-sm font-medium text-gray-700">
          Agency email
        </label>
        <input
          id="partner-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
          placeholder="The email on your agency application"
        />
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={state === "sending"}
        className="w-full rounded-lg bg-[#1D6A5B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#16574A] disabled:opacity-60"
      >
        {state === "sending" ? "Sending…" : "Email me a sign-in link"}
      </button>
    </form>
  );
}
