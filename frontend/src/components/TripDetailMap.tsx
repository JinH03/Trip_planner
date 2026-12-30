"use client";

import TripMapSection from "@/components/TripMapSection";

import {
  buildTripMapMarkers,
  getMapDays,
  getTotalScheduleCount,
} from "@/utils/map";

import type {
  TripDetailResponse,
} from "@/types/trip";

interface TripDetailMapProps {
  trip: TripDetailResponse;
}

export default function TripDetailMap({
  trip,
}: TripDetailMapProps) {
  const days = getMapDays(trip.days);

  const markers = buildTripMapMarkers(
    trip.days,
  );

  const totalScheduleCount =
    getTotalScheduleCount(trip.days);

  return (
    <div className="mt-8">
      <TripMapSection
        days={days}
        markers={markers}
        totalScheduleCount={
          totalScheduleCount
        }
      />
    </div>
  );
}