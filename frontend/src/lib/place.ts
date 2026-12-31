import { apiFetch } from "@/lib/api";

import type {
  PlaceCreateRequest,
  PlaceResponse,
  PlaceSearchParams,
  PlaceSearchResult,
} from "@/types/place";

export function searchPlaces(
  params: PlaceSearchParams,
  signal?: AbortSignal,
): Promise<PlaceSearchResult[]> {
  const searchParams = new URLSearchParams({
    query: params.query.trim(),
  });

  if (params.trip_id !== undefined) {
    searchParams.set(
      "trip_id",
      String(params.trip_id),
    );
  }

  if (params.latitude !== undefined) {
    searchParams.set(
      "latitude",
      String(params.latitude),
    );
  }

  if (params.longitude !== undefined) {
    searchParams.set(
      "longitude",
      String(params.longitude),
    );
  }

  return apiFetch<PlaceSearchResult[]>(
    `/places/search?${searchParams.toString()}`,
    {
      method: "GET",
      signal,
    },
    true,
  );
}

export function createPlace(
  data: PlaceCreateRequest,
): Promise<PlaceResponse> {
  return apiFetch<PlaceResponse>(
    "/places",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(40000),
    },
    true,
  );
}

export function getPlaceDetails(
  externalPlaceId: string,
  signal?: AbortSignal,
): Promise<PlaceSearchResult> {
  const params = new URLSearchParams({
    external_place_id: externalPlaceId,
  });

  return apiFetch<PlaceSearchResult>(
    `/places/details?${params.toString()}`,
    {
      method: "GET",
      signal:
        signal ?? AbortSignal.timeout(40000),
    },
    true,
  );
}