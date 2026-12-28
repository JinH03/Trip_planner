"use client";

import type {
  PlaceSearchResult,
} from "@/types/place";

interface PlaceSearchCardProps {
  place: PlaceSearchResult;
  disabled?: boolean;
  onSelect: (place: PlaceSearchResult) => void;
}

export default function PlaceSearchCard({
  place,
  disabled = false,
  onSelect,
}: PlaceSearchCardProps) {
  const hasCoordinates =
    place.latitude !== null &&
    place.longitude !== null;

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-300 hover:shadow-sm">
      <div className="flex items-start gap-3">
        <div
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-xl"
        >
          📍
        </div>

        <div className="min-w-0 flex-1">
          <h5 className="break-words font-semibold text-slate-900">
            {place.name}
          </h5>

          {place.address && (
            <p className="mt-1 break-words text-sm text-slate-500">
              {place.address}
            </p>
          )}

          {place.category && (
            <span className="mt-2 inline-block rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">
              {place.category}
            </span>
          )}

          {hasCoordinates && (
            <p className="mt-2 text-xs text-slate-400">
              위도: {place.latitude?.toFixed(5)}
              {" · "}
              경도: {place.longitude?.toFixed(5)}
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onSelect(place)}
          aria-label={`${place.name} 선택`}
          className="shrink-0 rounded-lg border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          선택
        </button>
      </div>
    </article>
  );
}