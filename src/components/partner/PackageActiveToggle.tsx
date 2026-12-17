"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function PackageActiveToggle({ id, active }: { id: string; active: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (active && !confirm("Pause this package? It will be hidden from the site until you resume it.")) return;
    setBusy(true);
    const res = await fetch(`/api/partner/packages/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !active }),
    });
    setBusy(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "Could not update the package.");
      return;
    }
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
    >
      {busy ? "…" : active ? "Pause" : "Resume"}
    </button>
  );
}
