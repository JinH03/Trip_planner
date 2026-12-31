"use client";

import { useEffect, useState } from "react";

import { requestPlaceDetails } from
  "@/lib/place-requests";

import { useAuth } from
  "@/contexts/AuthContext";

import type {
  PlaceResponse,
  PlaceSearchResult,
} from "@/types/place";

interface DetailsState {
  key: string;
  data: PlaceSearchResult | null;
  error: string;
}

export function usePlaceDetails(
  place: PlaceResponse | null,
) {
  const { user, isAuthenticated } = useAuth();

  const externalPlaceId =
    place?.source === "google"
      ? place.external_place_id
      : null;

  const [retryCount, setRetryCount] =
    useState(0);

  const [state, setState] =
    useState<DetailsState | null>(null);

  const requestKey =
    isAuthenticated && externalPlaceId
      ? `${user?.id}:${externalPlaceId}:${retryCount}`
      : null;

  useEffect(() => {
    if (!externalPlaceId || !requestKey) {
      return;
    }

    let cancelled = false;

    requestPlaceDetails(externalPlaceId)
      .then((data) => {
        if (!cancelled) {
          setState({
            key: requestKey,
            data,
            error: "",
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({
            key: requestKey,
            data: null,
            error:
              "장소 정보를 불러오지 못했습니다.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [externalPlaceId, requestKey]);

  const currentState =
    state?.key === requestKey
      ? state
      : null;

  const data =
    place?.source === "manual"
      ? place
      : currentState?.data ?? null;

  const isLoading =
    requestKey !== null &&
    currentState === null;

  function retry() {
    setRetryCount(
      (previous) => previous + 1,
    );
  }

  return {
    data,
    isLoading,
    error: currentState?.error ?? "",
    retry,
  };
}