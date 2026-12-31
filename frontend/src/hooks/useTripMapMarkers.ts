"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import { requestPlaceDetails } from "@/lib/place-requests";
import { buildTripMapMarkers } from "@/utils/map";

import type { TripDetailResponse } from "@/types/trip";
import type { TripMapMarker } from "@/types/map";
import type { PlaceSearchResult } from "@/types/place";

interface MapState {
  trip: TripDetailResponse;
  retryCount: number;
  markers: TripMapMarker[];
  failedCount: number;
}

export function useTripMapMarkers(
  trip: TripDetailResponse,
) {
  const [state, setState] =
    useState<MapState | null>(null);

  const [retryCount, setRetryCount] =
    useState(0);

  const placeIds = useMemo(() => {
    const ids = new Set<string>();

    for (const day of trip.days) {
      for (const schedule of day.schedules) {
        const place = schedule.place_info;

        if (
          place?.source === "google" &&
          place.external_place_id
        ) {
          ids.add(place.external_place_id);
        }
      }
    }

    return Array.from(ids);
  }, [trip]);

  useEffect(() => {
    let cancelled = false;

    async function loadMarkers() {
      const detailsMap = new Map<
        string,
        PlaceSearchResult
      >();

      let failedCount = 0;

      // 동시에 최대 3개 장소 조회
      const batchSize = 3;

      for (
        let i = 0;
        i < placeIds.length;
        i += batchSize
      ) {
        if (cancelled) {
          return;
        }

        const batch = placeIds.slice(
          i,
          i + batchSize,
        );

        await Promise.all(
          batch.map(async (placeId) => {
            try {
              const details =
                await requestPlaceDetails(placeId);

              detailsMap.set(placeId, details);
            } catch {
              failedCount += 1;
            }
          }),
        );
      }

      if (cancelled) {
        return;
      }

      const resolvedDays = trip.days.map(
        (day) => ({
          ...day,

          schedules: day.schedules.map(
            (schedule) => {
              const place = schedule.place_info;

              if (!place) {
                return schedule;
              }

              if (place.source === "manual") {
                return schedule;
              }

              const details =
                place.source === "google" &&
                place.external_place_id
                  ? detailsMap.get(
                      place.external_place_id,
                    )
                  : undefined;

              return {
                ...schedule,

                place_info: details
                  ? {
                      ...place,
                      ...details,
                    }
                  : null,
              };
            },
          ),
        }),
      );

      setState({
        trip,
        retryCount,
        markers:
          buildTripMapMarkers(resolvedDays),
        failedCount,
      });
    }

    void loadMarkers();

    return () => {
      cancelled = true;
    };
  }, [trip, placeIds, retryCount]);

  const currentState =
    state?.trip === trip &&
    state.retryCount === retryCount
      ? state
      : null;

  function retry() {
    setRetryCount(
      (previous) => previous + 1,
    );
  }

  return {
    markers: currentState?.markers ?? [],
    failedCount:
      currentState?.failedCount ?? 0,
    isLoading: currentState === null,
    retry,
  };
}