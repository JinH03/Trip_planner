
import type {
  MapDayFilter,
  TripMapDay,
  TripMapMarker,
  TripMapMarkerGroup,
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

const MULTI_DAY_COLOR = "#334155";


export function getDayColor(
  dayNumber: number,
): string {

  if (
    !Number.isSafeInteger(dayNumber) ||
    dayNumber < 1
  ) {
    return DAY_COLORS[0];
  }

  return DAY_COLORS[
    (dayNumber - 1) % DAY_COLORS.length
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
  selectedDay: MapDayFilter = "all",
): TripMapMarker[] {

  return markers.filter((marker) => {

    if (
      !isValidCoordinate(
        marker.latitude,
        marker.longitude,
      )
    ) {
      return false;
    }

    if (selectedDay === "all") {
      return true;
    }

    return marker.dayId === selectedDay;
  });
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

          source: place.source,

          attributions:
            place.attributions ?? [],
        });
      },
    );
  }

  return markers;
}


export function getCoordinateKey(
  latitude: number,
  longitude: number,
): string {

  return `${latitude},${longitude}`;
}


export function groupMapMarkers(
  markers: TripMapMarker[],
): TripMapMarkerGroup[] {

  const groups = new Map<
    string,
    TripMapMarkerGroup
  >();

  const validMarkers = filterMapMarkers(
    markers,
    "all",
  );

  const sortedMarkers = [
    ...validMarkers,
  ].sort(
    (a, b) =>
      a.dayNumber - b.dayNumber ||
      a.orderNumber - b.orderNumber ||
      a.scheduleId - b.scheduleId,
  );

  for (const marker of sortedMarkers) {

    const key = getCoordinateKey(
      marker.latitude,
      marker.longitude,
    );

    const existingGroup = groups.get(key);

    if (existingGroup) {

      existingGroup.markers.push(marker);

      continue;
    }

    groups.set(key, {
      id: key,

      latitude: marker.latitude,

      longitude: marker.longitude,

      markers: [marker],

      dayNumbers: [],
    });
  }

  return Array.from(
    groups.values(),
  ).map((group) => ({
    ...group,

    dayNumbers: Array.from(
      new Set(
        group.markers.map(
          (marker) => marker.dayNumber,
        ),
      ),
    ).sort((a, b) => a - b),
  }));
}


export function getMarkerGroupColor(
  group: TripMapMarkerGroup,
): string {

  if (group.dayNumbers.length === 1) {

    return getDayColor(
      group.dayNumbers[0],
    );
  }

  return MULTI_DAY_COLOR;
}


export function getMarkerGroupLabel(
  group: TripMapMarkerGroup,
): string {

  if (group.markers.length === 1) {

    return String(
      group.markers[0].orderNumber,
    );
  }

  return String(group.markers.length);
}
