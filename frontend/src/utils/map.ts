import type {
  TripMapMarker,
  TripMapDay,
  MapDayFilter,
} from "@/types/map";

import type {
  TripDayWithSchedules,
} from "@/types/trip";

const DAY_COLORS = [
  "#2563eb",
  "#16a34a",
  "#dc2626",
  "#9333ea",
  "#ea580c",
  "#0891b2",
  "#db2777",
];

export function getDayColor(
  dayNumber: number,
): string {
  const safeDayNumber =
    Number.isSafeInteger(dayNumber) &&
    dayNumber > 0
      ? dayNumber
      : 1;

  return DAY_COLORS[
    (safeDayNumber - 1) % DAY_COLORS.length
  ];
}

export function isValidCoordinate(
  latitude: unknown,
  longitude: unknown,
): boolean {
  return (
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

export function filterMapMarkers(
  markers: TripMapMarker[],
  filter: MapDayFilter,
): TripMapMarker[] {
  return markers.filter(
    (marker) =>
      isValidCoordinate(
        marker.latitude,
        marker.longitude,
      ) &&
      (
        filter === "all" ||
        marker.dayId === filter
      ),
  );
}

export function getMapDays(
  days: TripDayWithSchedules[],
): TripMapDay[] {
  return [...days]
    .sort(
      (a, b) =>
        a.day_number - b.day_number ||
        a.id - b.id,
    )
    .map((day) => ({
      id: day.id,
      dayNumber: day.day_number,
      date: day.date,
    }));
}

export function getTotalScheduleCount(
  days: TripDayWithSchedules[],
): number {
  return days.reduce(
    (total, day) =>
      total + day.schedules.length,
    0,
  );
}

export function buildTripMapMarkers(
  days: TripDayWithSchedules[],
): TripMapMarker[] {
  const markers: TripMapMarker[] = [];

  const sortedDays = [...days].sort(
    (a, b) =>
      a.day_number - b.day_number ||
      a.id - b.id,
  );

  for (const day of sortedDays) {
    const sortedSchedules = [
      ...day.schedules,
    ].sort(
      (a, b) =>
        a.order_index - b.order_index ||
        a.id - b.id,
    );

    sortedSchedules.forEach(
      (schedule, index) => {
        const place = schedule.place_info;

        if (!place) {
          return;
        }

        const latitude = place.latitude;
        const longitude = place.longitude;

        if (
          latitude === null ||
          longitude === null ||
          !isValidCoordinate(
            latitude,
            longitude,
          )
        ) {
          return;
        }

        markers.push({
          scheduleId: schedule.id,
          dayId: day.id,
          dayNumber: day.day_number,
          date: day.date,

          orderNumber: index + 1,

          title: schedule.title,
          placeName: place.name,
          address: place.address,

          latitude,
          longitude,

          startTime: schedule.start_time,
          endTime: schedule.end_time,
          memo: schedule.memo,
        });
      },
    );
  }

  return markers;
}