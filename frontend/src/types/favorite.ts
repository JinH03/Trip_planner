import type { PlaceResponse } from "@/types/place";

export interface FavoriteCreateRequest {
  place_id: number;
}

export interface FavoriteResponse {
  id: number;
  place_id: number;
  place: PlaceResponse;
}