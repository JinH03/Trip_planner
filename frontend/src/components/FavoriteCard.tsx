import FavoriteButton from "@/components/FavoriteButton";

import type {
  FavoriteResponse,
} from "@/types/favorite";

interface FavoriteCardProps {
  favorite: FavoriteResponse;
}

export default function FavoriteCard({
  favorite,
}: FavoriteCardProps) {
  const { place } = favorite;

  const hasCoordinates =
    place.latitude !== null &&
    place.longitude !== null;

  const mapParams = new URLSearchParams({
    api: "1",
    query: hasCoordinates
      ? `${place.latitude},${place.longitude}`
      : `${place.name} ${place.address ?? ""}`.trim(),
  });

  if (place.external_place_id) {
    mapParams.set(
      "query_place_id",
      place.external_place_id,
    );
  }

  const mapUrl =
    `https://www.google.com/maps/search/?${mapParams.toString()}`;

  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div
          aria-hidden="true"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-2xl"
        >
          📍
        </div>

        <FavoriteButton place={place} />
      </div>

      <div className="mt-4 flex-1">
        <h2 className="break-words text-lg font-bold text-slate-900">
          {place.name}
        </h2>

        <p className="mt-2 break-words text-sm leading-relaxed text-slate-600">
          {place.address ?? "등록된 주소가 없습니다."}
        </p>

        {place.category && (
          <span className="mt-3 inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            {place.category}
          </span>
        )}

        {hasCoordinates && (
          <div className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
            <p>
              위도: {place.latitude?.toFixed(5)}
            </p>

            <p className="mt-1">
              경도: {place.longitude?.toFixed(5)}
            </p>
          </div>
        )}
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <a
          href={mapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full items-center justify-center rounded-lg border border-blue-200 px-4 py-2.5 text-sm font-semibold text-blue-600 transition-colors hover:bg-blue-50"
        >
          Google Maps에서 보기 ↗
        </a>
      </div>
    </article>
  );
}