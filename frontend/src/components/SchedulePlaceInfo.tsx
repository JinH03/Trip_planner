import FavoriteButton from "@/components/FavoriteButton";

import type {
  ScheduleResponse,
} from "@/types/schedule";

interface SchedulePlaceInfoProps {
  schedule: ScheduleResponse;
  disabled?: boolean;
}

export default function SchedulePlaceInfo({
  schedule,
  disabled = false,
}: SchedulePlaceInfoProps) {
  const place = schedule.place_info;

  if (!place && !schedule.place) {
    return null;
  }

  if (!place) {
    return (
      <div className="rounded-lg bg-slate-50 p-3">
        <p className="break-words text-sm text-slate-700">
          📍 {schedule.place}
        </p>

        <p className="mt-1 text-xs text-slate-400">
          직접 입력한 장소
        </p>
      </div>
    );
  }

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
    <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-start gap-3">
        <div
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-lg"
        >
          📍
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-blue-600">
            연결된 장소
          </p>

          <h5 className="mt-1 break-words font-semibold text-slate-900">
            {place.name}
          </h5>

          {place.address && (
            <p className="mt-1 break-words text-sm text-slate-600">
              {place.address}
            </p>
          )}

          {place.category && (
            <span className="mt-2 inline-block rounded-full bg-white px-3 py-1 text-xs text-slate-600">
              {place.category}
            </span>
          )}

          {hasCoordinates && (
            <p className="mt-2 text-xs text-slate-500">
              위도: {place.latitude?.toFixed(5)}
              {" · "}
              경도: {place.longitude?.toFixed(5)}
            </p>
          )}

          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50"
          >
            Google Maps에서 보기 ↗
          </a>
        </div>

        <FavoriteButton
          place={place}
          disabled={disabled}
        />
      </div>
    </section>
  );
}