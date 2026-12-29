import { apiFetch } from "@/lib/api";

import type {
  FavoriteCreateRequest,
  FavoriteResponse,
} from "@/types/favorite";

export function getFavorites(): Promise<
  FavoriteResponse[]
> {
  return apiFetch<FavoriteResponse[]>(
    "/favorites",
    {
      method: "GET",
    },
    true,
  );
}

export function createFavorite(
  data: FavoriteCreateRequest,
): Promise<FavoriteResponse> {
  return apiFetch<FavoriteResponse>(
    "/favorites",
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

export function deleteFavorite(
  placeId: number,
): Promise<void> {
  return apiFetch<void>(
    `/favorites/${placeId}`,
    {
      method: "DELETE",
    },
    true,
  );
}