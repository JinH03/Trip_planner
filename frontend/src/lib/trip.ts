
import { apiFetch } from "@/lib/api";

import type {
  TripCreateRequest,
  TripResponse,
} from "@/types/trip";

export function getTrips(): Promise<TripResponse[]> {
  return apiFetch<TripResponse[]>(
    "/trips",
    {
      method: "GET",
    },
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
