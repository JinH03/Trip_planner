"use client";

import { useId, useState } from "react";

import LivePlaceInfo from "@/components/LivePlaceInfo";

import { useFavorites } from "@/contexts/FavoriteContext";
import { useFavoriteSearch } from "@/hooks/useFavoriteSearch";

import type { PlaceResponse } from "@/types/place";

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

  const {
    filteredFavorites,
    isSearching,
    failedCount,
    retry,
  } = useFavoriteSearch(
    favorites,
    query,
  );

  const isDisabled =
    disabled ||
    isLoading ||
    isMutating ||
    Boolean(error);

  return (
    <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      {/* Header */}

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

      {/* Loading */}

      {isLoading && (
        <p
          role="status"
          className="py-6 text-center text-sm text-slate-500"
        >
          즐겨찾기를 불러오는 중입니다.
        </p>
      )}

      {/* Error */}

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

      {/* Empty State */}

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

      {/* Search & List */}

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

            {isSearching && (
              <p
                role="status"
                className="py-4 text-center text-sm text-slate-500"
              >
                장소 정보를 검색하고 있습니다.
              </p>
            )}

            {!isSearching && failedCount > 0 && (
              <div
                role="alert"
                className="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3"
              >
                <p className="text-xs text-amber-700">
                  {failedCount}개 장소의 정보를
                  조회하지 못했습니다.
                </p>

                <button
                  type="button"
                  disabled={isDisabled}
                  onClick={retry}
                  className="mt-2 text-xs font-semibold text-amber-700 underline disabled:opacity-50"
                >
                  다시 시도
                </button>
              </div>
            )}

            {!isSearching && (
              <>
                {filteredFavorites.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-500">
                    확인 가능한 검색 결과가 없습니다.
                  </p>
                ) : (
                  <div className="max-h-80 space-y-2 overflow-y-auto">
                    {filteredFavorites.map(
                      ({ id, place }) => {
                        const canSelect =
                          place.source === "manual" ||
                          (
                            place.source === "google" &&
                            Boolean(place.external_place_id)
                          );

                        return (
                          <article
                            key={id}
                            className="rounded-lg border border-slate-200 bg-white p-3"
                          >
                            <div className="flex items-start gap-3">
                              <span
                                aria-hidden="true"
                                className="mt-1 text-red-500"
                              >
                                ♥
                              </span>

                              <div className="min-w-0 flex-1 break-words">
                                <LivePlaceInfo
                                  place={place}
                                />
                              </div>

                              <button
                                type="button"
                                disabled={
                                  isDisabled ||
                                  !canSelect
                                }
                                onClick={() =>
                                  onSelect(place)
                                }
                                className="shrink-0 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                선택
                              </button>
                            </div>
                          </article>
                        );
                      },
                    )}
                  </div>
                )}
              </>
            )}
          </>
        )}
    </section>
  );
}