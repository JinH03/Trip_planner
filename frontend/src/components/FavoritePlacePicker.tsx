"use client";

import { useId, useState } from "react";

import {
  useFavorites,
} from "@/contexts/FavoriteContext";

import type {
  PlaceResponse,
} from "@/types/place";

interface FavoritePlacePickerProps {
  disabled?: boolean;
  onSelect: (place: PlaceResponse) => void;
}

export default function FavoritePlacePicker({
  disabled = false,
  onSelect,
}: FavoritePlacePickerProps) {
  const searchId = useId();

  const {
    favorites,
    isLoading,
    isMutating,
    error,
    refreshFavorites,
  } = useFavorites();

  const [query, setQuery] = useState("");

  const normalizedQuery =
    query.trim().toLowerCase();

  const filteredFavorites =
    favorites.filter(({ place }) =>
      [
        place.name,
        place.address ?? "",
        place.category ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery),
    );

  const isDisabled =
    disabled ||
    isLoading ||
    isMutating ||
    Boolean(error);

  return (
    <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h4 className="font-semibold text-slate-900">
            내 즐겨찾기
          </h4>

          <p className="mt-1 text-xs text-slate-500">
            저장한 장소를 일정에 추가하세요.
          </p>
        </div>

        <span className="text-sm font-medium text-slate-500">
          {favorites.length}개
        </span>
      </div>

      {isLoading && (
        <p
          role="status"
          className="py-6 text-center text-sm text-slate-500"
        >
          즐겨찾기를 불러오는 중입니다.
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3"
        >
          <p className="text-sm text-red-600">
            {error}
          </p>

          <button
            type="button"
            onClick={refreshFavorites}
            disabled={
              disabled ||
              isLoading ||
              isMutating
            }
            className="mt-2 text-sm font-semibold text-blue-600 hover:underline disabled:opacity-50"
          >
            다시 불러오기
          </button>
        </div>
      )}

      {!isLoading &&
        !error &&
        favorites.length === 0 && (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center">
            <p className="text-2xl text-red-400">
              ♡
            </p>

            <p className="mt-2 text-sm font-semibold text-slate-700">
              저장된 즐겨찾기가 없습니다.
            </p>

            <p className="mt-1 text-xs text-slate-500">
              장소 검색 결과의 하트 버튼을
              눌러 장소를 저장해 보세요.
            </p>
          </div>
        )}

      {!isLoading &&
        !error &&
        favorites.length > 0 && (
          <>
            <label
              htmlFor={searchId}
              className="sr-only"
            >
              즐겨찾기 장소 검색
            </label>

            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(event) =>
                setQuery(event.target.value)
              }
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                }
              }}
              disabled={disabled}
              placeholder="장소 이름 또는 주소 검색"
              className="mb-3 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />

            {filteredFavorites.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                검색 결과가 없습니다.
              </p>
            ) : (
              <div className="max-h-80 space-y-2 overflow-y-auto">
                {filteredFavorites.map(
                  ({ id, place }) => (
                    <article
                      key={id}
                      className="rounded-lg border border-slate-200 bg-white p-3"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="text-red-500"
                        >
                          ♥
                        </span>

                        <div className="min-w-0 flex-1">
                          <h5 className="break-words text-sm font-semibold text-slate-900">
                            {place.name}
                          </h5>

                          {place.address && (
                            <p className="mt-1 break-words text-xs text-slate-500">
                              {place.address}
                            </p>
                          )}

                          {place.category && (
                            <p className="mt-1 text-xs text-slate-400">
                              {place.category}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={isDisabled}
                          onClick={() =>
                            onSelect(place)
                          }
                          aria-label={`${place.name} 선택`}
                          className="shrink-0 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          선택
                        </button>
                      </div>
                    </article>
                  ),
                )}
              </div>
            )}
          </>
        )}
    </section>
  );
}