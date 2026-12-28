
import { apiFetch } from "@/lib/api";

import type {
  PlaceSearchParams,
  PlaceSearchResult,
  PlaceCreateRequest,
  PlaceResponse,
} from "@/types/place";

export function searchPlaces(
  params: PlaceSearchParams,
  signal?: AbortSignal,
): Promise<PlaceSearchResult[]> {
  const searchParams = new URLSearchParams();

  searchParams.set(
    "query",
    params.query.trim(),
  );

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
    },
    true,
  );
}