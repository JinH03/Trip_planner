import { getPlaceDetails } from "@/lib/place";
import { getAccessToken } from "@/lib/token";

import type {
  PlaceSearchResult,
} from "@/types/place";

const pendingRequests = new Map<
  string,
  Promise<PlaceSearchResult>
>();

export function requestPlaceDetails(
  externalPlaceId: string,
): Promise<PlaceSearchResult> {
  const token = getAccessToken();

  const key = JSON.stringify([
    token,
    externalPlaceId,
  ]);

  const existingRequest =
    pendingRequests.get(key);

  if (existingRequest) {
    return existingRequest;
  }

  const request = getPlaceDetails(
    externalPlaceId,
  ).finally(() => {
    pendingRequests.delete(key);
  });

  pendingRequests.set(key, request);

  return request;
}