"use client";

import TripMapSection from "@/components/TripMapSection";

import { useTripMapMarkers } from "@/hooks/useTripMapMarkers";

import {
  getMapDays,
  getTotalScheduleCount,
} from "@/utils/map";

import type { TripDetailResponse } from "@/types/trip";

interface TripDetailMapProps {
  trip: TripDetailResponse;
}

export default function TripDetailMap({
  trip,
}: TripDetailMapProps) {
  const {
    markers,
    failedCount,
    isLoading,
    retry,
  } = useTripMapMarkers(trip);

  const days = getMapDays(trip.days);

  const totalScheduleCount =
    getTotalScheduleCount(trip.days);

  return (
    <div className="mt-8 space-y-4">
      {isLoading ? (
        <section
          role="status"
          aria-busy="true"
          className="flex h-[420px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white"
        >
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />

          <p className="mt-4 text-sm text-slate-600">
            여행 장소 정보를 불러오는 중입니다.
          </p>
        </section>
      ) : (
        <>
          {failedCount > 0 && (
            <div
              role="alert"
              className="rounded-xl border border-amber-200 bg-amber-50 p-4"
            >
              <p className="text-sm text-amber-800">
                {failedCount}개 장소의 정보를
                불러오지 못했습니다.
              </p>

              <button
                type="button"
                onClick={retry}
                className="mt-2 text-sm font-semibold text-amber-700 underline"
              >
                다시 시도
              </button>
            </div>
          )}

          <TripMapSection
            days={days}
            markers={markers}
            totalScheduleCount={
              totalScheduleCount
            }
          />
        </>
      )}
    </div>
  );
}