import FavoriteButton from "@/components/FavoriteButton";
import LivePlaceInfo from "@/components/LivePlaceInfo";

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

  const mapParams = new URLSearchParams({
    api: "1",
  });

  let mapUrl: string | null = null;

  if (
    place.source === "google" &&
    place.external_place_id
  ) {
    mapParams.set("query", "Google 장소");

    mapParams.set(
      "query_place_id",
      place.external_place_id,
    );

    mapUrl =
      `https://www.google.com/maps/search/?${mapParams.toString()}`;
  } else if (place.source === "manual") {
    const hasCoordinates =
      place.latitude !== null &&
      place.longitude !== null;

    mapParams.set(
      "query",
      hasCoordinates
        ? `${place.latitude},${place.longitude}`
        : `${place.name} ${place.address ?? ""}`.trim(),
    );

    mapUrl =
      `https://www.google.com/maps/search/?${mapParams.toString()}`;
  }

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

      <div className="mt-4 min-w-0 flex-1 break-words">
        <LivePlaceInfo place={place} />
      </div>

      {mapUrl && (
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
      )}
    </article>
  );
}