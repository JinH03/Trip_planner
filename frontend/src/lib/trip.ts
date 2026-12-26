
import { apiFetch } from "@/lib/api";

import type {
  TripCreateRequest,
  TripUpdateRequest,
  TripResponse,
  TripDetailResponse,
} from "@/types/trip";

export function getTrips(): Promise<TripResponse[]> {
  return apiFetch<TripResponse[]>(
    "/trips",
    { method: "GET" },
    true,
  );
}

export function createTrip(
  data: TripCreateRequest,
): Promise<TripResponse> {
  return apiFetch<TripResponse>(
    "/trips",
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

export function getTrip(
  tripId: number,
): Promise<TripResponse> {
  return apiFetch<TripResponse>(
    `/trips/${tripId}`,
    { method: "GET" },
    true,
  );
}

export function getTripDetail(
  tripId: number,
): Promise<TripDetailResponse> {
  return apiFetch<TripDetailResponse>(
    `/trips/${tripId}/detail`,
    { method: "GET" },
    true,
  );
}

export function updateTrip(
  tripId: number,
  data: TripUpdateRequest,
): Promise<TripResponse> {
  return apiFetch<TripResponse>(
    `/trips/${tripId}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
    true,
  );
}

export function deleteTrip(
  tripId: number,
): Promise<void> {
  return apiFetch<void>(
    `/trips/${tripId}`,
    { method: "DELETE" },
    true,
  );
}
