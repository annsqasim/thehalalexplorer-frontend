const TONES = {
  green: "bg-[#E8F5F1] text-[#1D6A5B]",
  amber: "bg-amber-50 text-amber-800",
  red: "bg-red-50 text-red-700",
  gray: "bg-gray-100 text-gray-700",
};

export function StatusPill({ label, tone }: { label: string; tone: keyof typeof TONES }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${TONES[tone]}`}>{label}</span>;
}
