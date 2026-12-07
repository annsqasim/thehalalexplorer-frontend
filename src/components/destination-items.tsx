import Link from 'next/link';
import type { HalalFoodItem, HalalStatus, MarketItem, MosqueItem as MosqueItemData, NearbyPlace } from '@/types';

/** Google Maps search for a place, unless the editor gave an exact link. */
export function mapsLink(name: string, city: string, country: string, area?: string, mapsUrl?: string): string {
  if (mapsUrl) return mapsUrl;
  const query = [name, area, city, country].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

const HALAL_STATUS: Record<HalalStatus, { label: string; className: string }> = {
  certified: { label: 'Halal certified', className: 'bg-[#E8F5F1] text-[#1D6A5B]' },
  'muslim-owned': { label: 'Muslim-owned', className: 'bg-[#E8F5F1] text-[#1D6A5B]' },
  'all-halal': { label: 'All halal', className: 'bg-[#E8F5F1] text-[#1D6A5B]' },
  options: { label: 'Halal options, ask staff', className: 'bg-amber-50 text-amber-800' },
};

function DirectionsLink({ href, name }: { href: string; name: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Directions to ${name} on Google Maps`}
      className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-semibold text-[#1D6A5B] hover:underline"
    >
      <span aria-hidden>📍</span> Directions
    </a>
  );
}

function AreaChip({ area }: { area?: string }) {
  if (!area) return null;
  return <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] text-gray-600">{area}</span>;
}

/** Responsive grid for place cards: 1 column on phones, 2 on tablets and up. */
export function PlaceGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>;
}

interface PlaceContext {
  city: string;
  country: string;
}

export function FoodCard({ item, city, country }: { item: HalalFoodItem } & PlaceContext) {
  const status = item.halalStatus ? HALAL_STATUS[item.halalStatus] : undefined;
  // Dishes have no address; only restaurants (with an area or status) get directions.
  const isPlace = Boolean(item.area || item.halalStatus || item.mapsUrl);
  return (
    <div className="flex h-full flex-col rounded-xl border border-gray-200 bg-white p-4">
      <div className="flex items-start gap-3">
        <span className="flex-shrink-0 text-2xl" aria-hidden>{item.emoji || '🍽️'}</span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-gray-900">{item.name}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <AreaChip area={item.area} />
            {status && <span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${status.className}`}>{status.label}</span>}
            {item.priceLevel ? (
              <span className="text-[11px] font-semibold text-gray-500" aria-label={`Price level ${item.priceLevel} of 3`}>
                {'$'.repeat(Math.min(3, Math.max(1, item.priceLevel)))}
              </span>
            ) : null}
          </div>
        </div>
      </div>
      {item.description && <p className="mt-2 text-sm leading-relaxed text-gray-600">{item.description}</p>}
      {isPlace && <DirectionsLink href={mapsLink(item.name, city, country, item.area, item.mapsUrl)} name={item.name} />}
    </div>
  );
}

export function MosqueCard({ item, city, country }: { item: MosqueItemData } & PlaceContext) {
  return (
    <div className="flex h-full flex-col rounded-xl bg-[#E8F5F1] p-4">
      <div className="flex items-start gap-3">
        <span className="flex-shrink-0 text-2xl" aria-hidden>🕌</span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-[#1D6A5B]">{item.name}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <AreaChip area={item.area} />
            {item.isLandmark && (
              <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">Landmark</span>
            )}
          </div>
        </div>
      </div>
      {item.description && <p className="mt-2 text-sm leading-relaxed text-gray-700">{item.description}</p>}
      <DirectionsLink href={mapsLink(item.name, city, country, item.area, item.mapsUrl)} name={item.name} />
    </div>
  );
}

export function MarketCard({ item, city, country }: { item: MarketItem } & PlaceContext) {
  return (
    <div className="flex h-full flex-col rounded-xl border border-gray-200 bg-white p-4">
      <div className="flex items-start gap-3">
        <span className="flex-shrink-0 text-2xl" aria-hidden>{item.emoji || '🛍️'}</span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-gray-900">{item.name}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <AreaChip area={item.area} />
          </div>
        </div>
      </div>
      {item.description && <p className="mt-2 text-sm leading-relaxed text-gray-600">{item.description}</p>}
      {(item.bestFor || item.hours) && (
        <dl className="mt-2 space-y-0.5 text-xs text-gray-600">
          {item.bestFor && (
            <div><dt className="inline font-semibold text-gray-700">Best for: </dt><dd className="inline">{item.bestFor}</dd></div>
          )}
          {item.hours && (
            <div><dt className="inline font-semibold text-gray-700">Hours: </dt><dd className="inline">{item.hours}</dd></div>
          )}
        </dl>
      )}
      <DirectionsLink href={mapsLink(item.name, city, country, item.area, item.mapsUrl)} name={item.name} />
    </div>
  );
}

export function NearbyPlaceCard({ item, country }: { item: NearbyPlace } & PlaceContext) {
  const guide = item.destination?.slug?.current;
  return (
    <div className="flex h-full flex-col rounded-xl border border-gray-200 bg-white p-4">
      <div className="flex items-start gap-3">
        <span className="flex-shrink-0 text-2xl" aria-hidden>🧭</span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-gray-900">{item.name}</p>
          {item.distance && <p className="mt-0.5 text-xs font-medium text-[#1D6A5B]">{item.distance}</p>}
        </div>
      </div>
      {item.description && <p className="mt-2 text-sm leading-relaxed text-gray-600">{item.description}</p>}
      <div className="mt-auto flex flex-wrap gap-x-4 pt-3">
        {guide && (
          <Link href={`/destinations/${guide}`} className="text-xs font-semibold text-[#1D6A5B] hover:underline">
            Read our {item.name} guide →
          </Link>
        )}
        <a
          href={mapsLink(item.name, '', country, undefined, item.mapsUrl)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${item.name} on Google Maps`}
          className="text-xs font-semibold text-[#1D6A5B] hover:underline"
        >
          📍 Map
        </a>
      </div>
    </div>
  );
}

interface DestinationRatings {
  halalFood?: number;
  mosques?: number;
  modestDress?: number;
  safety?: number;
}

const RATING_CONFIG = [
  { key: 'halalFood' as const, emoji: '🥩', label: 'Halal Food' },
  { key: 'mosques' as const, emoji: '🕌', label: 'Mosques' },
  { key: 'modestDress' as const, emoji: '👗', label: 'Modest Dress' },
  { key: 'safety' as const, emoji: '🛡', label: 'Safety' },
];

function renderStars(value: number) {
  const filled = Math.round(Math.min(5, Math.max(0, value)));
  return '★'.repeat(filled) + '☆'.repeat(5 - filled);
}

export function RatingRow({ ratings }: { ratings?: DestinationRatings }) {
  if (!ratings) return null;
  const hasAny = RATING_CONFIG.some((c) => ratings[c.key]);
  if (!hasAny) return null;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
      {RATING_CONFIG.map(({ key, emoji, label }) => {
        const value = ratings[key];
        if (!value) return null;
        return (
          <div key={key} className="bg-white border border-gray-200 rounded-xl p-4 text-center">
            <div className="text-2xl mb-1">{emoji}</div>
            <p className="text-gray-400 text-[10px] uppercase tracking-wider font-semibold">{label}</p>
            <p className="text-[#F59E0B] text-xs mt-1">{renderStars(value)}</p>
            <p className="text-gray-700 text-xs font-semibold mt-0.5">{value}/5</p>
          </div>
        );
      })}
    </div>
  );
}
