
"use client";

import PlaceAttribution from
  "@/components/PlaceAttribution";

import type {
  PlaceSearchResult,
  PlaceSource,
} from "@/types/place";

interface SelectedPlaceCardProps {
  place: PlaceSearchResult;

  source?: PlaceSource;

  disabled?: boolean;

  onRemove: () => void;
}

export default function SelectedPlaceCard({
  place,
  source = "google",
  disabled = false,
  onRemove,
}: SelectedPlaceCardProps) {

  return (
    <article className="rounded-xl border border-green-200 bg-green-50 p-4">

      <div className="flex items-start gap-3">

        <div
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-green-100 text-xl"
        >
          📍
        </div>

        <div className="min-w-0 flex-1">

          <p className="mb-1 text-xs font-semibold text-green-700">
            선택된 장소
          </p>

          <h5 className="break-words font-bold text-slate-900">
            {place.name}
          </h5>

          {place.address && (
            <p className="mt-1 break-words text-sm text-slate-600">
              {place.address}
            </p>
          )}

          {place.category && (
            <p className="mt-2 text-xs text-slate-500">
              {place.category}
            </p>
          )}

          {place.latitude !== null &&
            place.longitude !== null && (
              <p className="mt-2 text-xs text-slate-500">
                위도: {place.latitude.toFixed(5)}
                {" · "}
                경도: {place.longitude.toFixed(5)}
              </p>
            )}

          <PlaceAttribution
            source={source}
            attributions={place.attributions}
            className="mt-3"
          />

        </div>

        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          className="shrink-0 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
        >
          선택 해제
        </button>

      </div>

    </article>
  );
}
