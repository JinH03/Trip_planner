"use client";

import { useEffect, useMemo, useState } from "react";

import { requestPlaceDetails } from "@/lib/place-requests";
import { useAuth } from "@/contexts/AuthContext";

import type { FavoriteResponse } from "@/types/favorite";
import type { PlaceSearchResult } from "@/types/place";

interface FavoriteSearchState {
  requestKey: string;
  details: Map<string, PlaceSearchResult>;
  failedCount: number;
}

export function useFavoriteSearch(
  favorites: FavoriteResponse[],
  query: string,
) {
  const { user, isAuthenticated } = useAuth();

  const [state, setState] =
    useState<FavoriteSearchState | null>(null);

  const [retryCount, setRetryCount] =
    useState(0);

  const normalizedQuery =
    query.trim().toLowerCase();

  const placeIds = useMemo(() => {
    const ids = new Set<string>();

    for (const { place } of favorites) {
      if (
        place.source === "google" &&
        place.external_place_id
      ) {
        ids.add(place.external_place_id);
      }
    }

    return Array.from(ids).sort();
  }, [favorites]);

  const requestKey = JSON.stringify([
    user?.id,
    placeIds,
    retryCount,
  ]);

  const shouldLoad =
    isAuthenticated &&
    normalizedQuery.length > 0 &&
    placeIds.length > 0;

  useEffect(() => {
    if (!shouldLoad) {
      return;
    }

    let cancelled = false;

    async function loadDetails() {
      const details = new Map<
        string,
        PlaceSearchResult
      >();

      let failedCount = 0;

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
              const result =
                await requestPlaceDetails(placeId);

              details.set(placeId, result);
            } catch {
              failedCount += 1;
            }
          }),
        );
      }

      if (!cancelled) {
        setState({
          requestKey,
          details,
          failedCount,
        });
      }
    }

    void loadDetails();

    return () => {
      cancelled = true;
    };
  }, [shouldLoad, placeIds, requestKey]);

  const currentState =
    state?.requestKey === requestKey
      ? state
      : null;

  const isSearching =
    shouldLoad && currentState === null;

  const filteredFavorites = favorites.filter(
    ({ place }) => {
      if (!normalizedQuery) {
        return true;
      }

      const details =
        place.source === "manual"
          ? place
          : place.source === "google" &&
              place.external_place_id
            ? currentState?.details.get(
                place.external_place_id,
              )
            : undefined;

      if (!details) {
        return false;
      }

      const searchableText = [
        details.name,
        details.address ?? "",
        details.category ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(
        normalizedQuery,
      );
    },
  );

  function retry() {
    setRetryCount((previous) => previous + 1);
  }

  return {
    filteredFavorites,
    isSearching,
    failedCount: normalizedQuery
      ? currentState?.failedCount ?? 0
      : 0,
    retry,
  };
}