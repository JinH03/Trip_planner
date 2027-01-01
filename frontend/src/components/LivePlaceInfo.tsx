
"use client";

import PlaceAttribution from
  "@/components/PlaceAttribution";

import { usePlaceDetails } from
  "@/hooks/usePlaceDetails";

import type { PlaceResponse } from
  "@/types/place";

interface LivePlaceInfoProps {
  place: PlaceResponse;
}

export default function LivePlaceInfo({
  place,
}: LivePlaceInfoProps) {
  const {
    data,
    isLoading,
    error,
    retry,
  } = usePlaceDetails(place);

  if (isLoading) {
    return (
      <p
        role="status"
        className="text-sm text-slate-500"
      >
        장소 정보를 불러오는 중입니다.
      </p>
    );
  }

  if (error) {
    return (
      <div className="space-y-2">
        <p
          role="alert"
          className="text-sm text-red-600"
        >
          {error}
        </p>

        <button
          type="button"
          onClick={retry}
          className="text-sm font-medium text-blue-600"
        >
          다시 시도
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <p className="text-sm text-slate-500">
        확인 가능한 장소 정보가 없습니다.
      </p>
    );
  }

  return (
    <div className="space-y-1">
      <p className="break-words font-semibold text-slate-900">
        {data.name}
      </p>

      {data.address && (
        <p className="break-words text-sm text-slate-600">
          {data.address}
        </p>
      )}

      {data.category && (
        <p className="text-xs text-slate-500">
          {data.category}
        </p>
      )}

      <PlaceAttribution
        source={place.source}
        attributions={data.attributions}
        className="mt-2"
      />
    </div>
  );
}
