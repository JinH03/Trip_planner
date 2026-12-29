"use client";

import {
  useRef,
  useState,
} from "react";

import { useAuth } from "@/contexts/AuthContext";

import {
  useFavorites,
} from "@/contexts/FavoriteContext";

import type {
  PlaceSearchResult,
  PlaceResponse,
} from "@/types/place";

interface FavoriteButtonProps {
  place: PlaceSearchResult | PlaceResponse;
  disabled?: boolean;
  showLabel?: boolean;
}

function isStoredPlace(
  place: PlaceSearchResult | PlaceResponse,
): place is PlaceResponse {
  return "id" in place;
}

export default function FavoriteButton({
  place,
  disabled = false,
  showLabel = false,
}: FavoriteButtonProps) {
  const {
    isAuthenticated,
    isLoading: authLoading,
  } = useAuth();

  const {
    isFavorite,
    findFavoriteByExternalId,
    addFavorite,
    addFavoriteFromSearch,
    removeFavorite,
    refreshFavorites,
    isLoading,
    isMutating,
    error: favoriteError,
  } = useFavorites();

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const submitting = useRef(false);

  const storedPlace =
    isStoredPlace(place);

  const matchedFavorite =
    findFavoriteByExternalId(
      place.external_place_id,
    );

  const placeId = storedPlace
    ? place.id
    : matchedFavorite?.place_id;

  const favorited =
    placeId !== undefined &&
    isFavorite(placeId);

  const isDisabled =
    disabled ||
    authLoading ||
    !isAuthenticated ||
    isLoading ||
    isMutating ||
    loading ||
    Boolean(favoriteError);

  const actionLabel = favorited
    ? "즐겨찾기 삭제"
    : "즐겨찾기 추가";

  async function handleToggle() {
    if (
      isDisabled ||
      submitting.current
    ) {
      return;
    }

    submitting.current = true;
    setLoading(true);
    setError("");

    try {
      if (
        favorited &&
        placeId !== undefined
      ) {
        await removeFavorite(placeId);
      } else if (isStoredPlace(place)) {
        await addFavorite(place.id);
      } else {
        await addFavoriteFromSearch(place);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "즐겨찾기 처리에 실패했습니다.",
      );
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  function handleRetry() {
    setError("");
    refreshFavorites();
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        type="button"
        onClick={() => void handleToggle()}
        disabled={isDisabled}
        aria-pressed={favorited}
        aria-label={`${place.name} ${actionLabel}`}
        aria-busy={loading}
        title={
          !isAuthenticated
            ? "로그인이 필요합니다."
            : actionLabel
        }
        className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          favorited
            ? "border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
            : "border-slate-200 bg-white text-slate-500 hover:border-red-200 hover:text-red-500"
        }`}
      >
        {loading ? (
          <span
            aria-hidden="true"
            className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        ) : (
          <svg
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill={
              favorited
                ? "currentColor"
                : "none"
            }
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        )}

        {showLabel && (
          <span>
            {loading
              ? "처리 중..."
              : actionLabel}
          </span>
        )}
      </button>

      {(error || favoriteError) && (
        <div className="max-w-xs rounded-lg border border-red-200 bg-red-50 p-2">
          <p
            role="alert"
            className="text-xs text-red-600"
          >
            {favoriteError || error}
          </p>

          <button
            type="button"
            onClick={handleRetry}
            disabled={
              disabled ||
              isLoading ||
              isMutating ||
              loading
            }
            className="mt-2 text-xs font-semibold text-blue-600 hover:underline disabled:opacity-50"
          >
            즐겨찾기 상태 다시 확인
          </button>
        </div>
      )}
    </div>
  );
}