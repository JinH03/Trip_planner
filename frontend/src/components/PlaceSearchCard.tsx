
"use client";

import FavoriteButton from
  "@/components/FavoriteButton";

import PlaceAttribution from
  "@/components/PlaceAttribution";

import type {
  PlaceSearchResult,
} from "@/types/place";

interface PlaceSearchCardProps {
  place: PlaceSearchResult;

  disabled?: boolean;

  onSelect: (
    place: PlaceSearchResult,
  ) => void;
}

export default function PlaceSearchCard({
  place,
  disabled = false,
  onSelect,
}: PlaceSearchCardProps) {

  const hasCoordinates =
    place.latitude !== null &&
    place.longitude !== null;

  const hasPlaceId =
    Boolean(place.external_place_id);

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 transition-shadow hover:shadow-sm">

      <div className="flex items-start justify-between gap-3">

        <div className="min-w-0 flex-1">

          <h4 className="break-words font-semibold text-slate-900">
            {place.name}
          </h4>

          {place.address && (
            <p className="mt-1 break-words text-sm text-slate-600">
              {place.address}
            </p>
          )}

          {place.category && (
            <span className="mt-2 inline-block rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
              {place.category}
            </span>
          )}

        </div>

        <FavoriteButton
          place={place}
          disabled={
            disabled || !hasPlaceId
          }
        />

      </div>

      {hasCoordinates && (
        <p className="mt-3 text-xs text-slate-500">
          위도: {place.latitude?.toFixed(5)}
          {" · "}
          경도: {place.longitude?.toFixed(5)}
        </p>
      )}

      <PlaceAttribution
        source="google"
        attributions={place.attributions}
        className="mt-3"
      />

      {!hasPlaceId && (
        <p className="mt-2 text-xs text-slate-500">
          외부 장소 ID가 없어 장소를
          선택하거나 즐겨찾기에
          추가할 수 없습니다.
        </p>
      )}

      <div className="mt-4 flex justify-end">

        <button
          type="button"
          onClick={() => onSelect(place)}
          disabled={
            disabled || !hasPlaceId
          }
          aria-label={`${place.name} 선택`}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          장소 선택
        </button>

      </div>

    </article>
  );
}
