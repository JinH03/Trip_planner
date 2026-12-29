"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import type { ReactNode } from "react";

import { useAuth } from "@/contexts/AuthContext";

import {
  getFavorites,
  createFavorite,
  deleteFavorite,
} from "@/lib/favorite";

import { createPlace } from "@/lib/place";
import { ApiError } from "@/lib/api";
import { getAccessToken } from "@/lib/token";

import type {
  FavoriteResponse,
} from "@/types/favorite";

import type {
  PlaceSearchResult,
  PlaceResponse,
} from "@/types/place";

interface FavoriteContextValue {
  favorites: FavoriteResponse[];
  isLoading: boolean;
  isMutating: boolean;
  error: string;

  isFavorite: (placeId: number) => boolean;

  findFavoriteByExternalId: (
    externalPlaceId: string | null,
  ) => FavoriteResponse | undefined;

  addFavorite: (
    placeId: number,
  ) => Promise<void>;

  addFavoriteFromSearch: (
    place: PlaceSearchResult,
  ) => Promise<void>;

  removeFavorite: (
    placeId: number,
  ) => Promise<void>;

  refreshFavorites: () => void;
}

const FavoriteContext =
  createContext<FavoriteContextValue | null>(
    null,
  );

function getFavoriteErrorMessage(
  error: unknown,
): string {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 401:
        return "로그인이 필요합니다.";

      case 403:
        return "접근 권한이 없습니다.";

      case 404:
        return "장소 또는 즐겨찾기를 찾을 수 없습니다.";

      case 409:
        return "이미 즐겨찾기에 추가된 장소입니다.";

      default:
        return error.message;
    }
  }

  return "즐겨찾기 요청 결과를 확인하지 못했습니다. 목록을 새로고침해 주세요.";
}

export function FavoriteProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user } = useAuth();

  return (
    <FavoriteSessionProvider
      key={user?.id ?? "guest"}
      userId={user?.id ?? null}
    >
      {children}
    </FavoriteSessionProvider>
  );
}

function FavoriteSessionProvider({
  children,
  userId,
}: {
  children: ReactNode;
  userId: number | null;
}) {
  const [favorites, setFavorites] =
    useState<FavoriteResponse[]>([]);

  const [isLoading, setIsLoading] =
    useState(userId !== null);

  const [isMutating, setIsMutating] =
    useState(false);

  const [error, setError] =
    useState("");

  const [retryCount, setRetryCount] =
    useState(0);

  const mounted = useRef(false);

  const mutationLock = useRef(false);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (userId === null) {
      return;
    }

    let cancelled = false;

    const requestToken = getAccessToken();

    async function loadFavorites() {
      try {
        const data = await getFavorites();

        if (
          !cancelled &&
          requestToken === getAccessToken()
        ) {
          setFavorites(data);
          setError("");
        }
      } catch (err) {
        if (
          !cancelled &&
          requestToken === getAccessToken()
        ) {
          setError(
            getFavoriteErrorMessage(err),
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadFavorites();

    return () => {
      cancelled = true;
    };
  }, [userId, retryCount]);

  function isFavorite(
    placeId: number,
  ): boolean {
    return favorites.some(
      (favorite) =>
        favorite.place_id === placeId,
    );
  }

  function findFavoriteByExternalId(
    externalPlaceId: string | null,
  ): FavoriteResponse | undefined {
    if (!externalPlaceId) {
      return undefined;
    }

    return favorites.find(
      (favorite) =>
        favorite.place.external_place_id ===
        externalPlaceId,
    );
  }

  function refreshFavorites(): void {
    if (
      userId === null ||
      isLoading ||
      mutationLock.current
    ) {
      return;
    }

    setError("");
    setIsLoading(true);
    setRetryCount((previous) => previous + 1);
  }

  async function runMutation(
    operation: (
      ensureActiveSession: () => void,
    ) => Promise<void>,
  ): Promise<void> {
    if (userId === null) {
      throw new Error(
        "로그인이 필요합니다.",
      );
    }

    if (
      isLoading ||
      mutationLock.current ||
      error
    ) {
      throw new Error(
        "즐겨찾기 상태를 확인한 후 다시 시도해 주세요.",
      );
    }

    const requestToken = getAccessToken();

    function ensureActiveSession() {
      if (
        !mounted.current ||
        !requestToken ||
        requestToken !== getAccessToken()
      ) {
        throw new Error(
          "인증 상태가 변경되었습니다.",
        );
      }
    }

    mutationLock.current = true;
    setIsMutating(true);

    try {
      ensureActiveSession();

      await operation(ensureActiveSession);

      ensureActiveSession();
    } catch (err) {
      const message =
        getFavoriteErrorMessage(err);

      if (
        mounted.current &&
        requestToken === getAccessToken()
      ) {
        setError(message);
      }

      throw new Error(message);
    } finally {
      mutationLock.current = false;

      if (mounted.current) {
        setIsMutating(false);
      }
    }
  }

  async function addFavorite(
    placeId: number,
  ): Promise<void> {
    if (isFavorite(placeId)) {
      return;
    }

    await runMutation(
      async (ensureActiveSession) => {
        const favorite =
          await createFavorite({
            place_id: placeId,
          });

        ensureActiveSession();

        setFavorites((previous) => [
          ...previous.filter(
            (item) =>
              item.place_id !==
              favorite.place_id,
          ),
          favorite,
        ]);
      },
    );
  }

  async function addFavoriteFromSearch(
    place: PlaceSearchResult,
  ): Promise<void> {
    const existing =
      findFavoriteByExternalId(
        place.external_place_id,
      );

    if (existing) {
      return;
    }

    await runMutation(
      async (ensureActiveSession) => {
        const storedPlace: PlaceResponse =
          await createPlace(place);

        ensureActiveSession();

        if (isFavorite(storedPlace.id)) {
          return;
        }

        const favorite =
          await createFavorite({
            place_id: storedPlace.id,
          });

        ensureActiveSession();

        setFavorites((previous) => [
          ...previous.filter(
            (item) =>
              item.place_id !==
              favorite.place_id,
          ),
          favorite,
        ]);
      },
    );
  }

  async function removeFavorite(
    placeId: number,
  ): Promise<void> {
    await runMutation(
      async (ensureActiveSession) => {
        await deleteFavorite(placeId);

        ensureActiveSession();

        setFavorites((previous) =>
          previous.filter(
            (favorite) =>
              favorite.place_id !== placeId,
          ),
        );
      },
    );
  }

  return (
    <FavoriteContext.Provider
      value={{
        favorites,
        isLoading,
        isMutating,
        error,
        isFavorite,
        findFavoriteByExternalId,
        addFavorite,
        addFavoriteFromSearch,
        removeFavorite,
        refreshFavorites,
      }}
    >
      {children}
    </FavoriteContext.Provider>
  );
}

export function useFavorites(): FavoriteContextValue {
  const context = useContext(
    FavoriteContext,
  );

  if (!context) {
    throw new Error(
      "useFavorites must be used within FavoriteProvider",
    );
  }

  return context;
}