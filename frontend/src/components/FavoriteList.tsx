"use client";

import { useState } from "react";
import Link from "next/link";

import FavoriteCard from "@/components/FavoriteCard";

import { useFavorites } from "@/contexts/FavoriteContext";
import { useFavoriteSearch } from "@/hooks/useFavoriteSearch";

export default function FavoriteList() {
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

  function handleRefresh() {
    refreshFavorites();
    retry();
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}

      <header className="mb-8">
        <p className="text-sm font-semibold text-blue-600">
          MY FAVORITES
        </p>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              즐겨찾기
            </h1>

            <p className="mt-2 text-sm text-slate-600">
              저장한 여행 장소를 한곳에서
              관리하세요.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={
              isLoading ||
              isMutating ||
              isSearching
            }
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading
              ? "불러오는 중..."
              : "새로고침"}
          </button>
        </div>
      </header>

      {/* Error */}

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4"
        >
          <p className="font-semibold text-red-700">
            즐겨찾기 상태 확인이 필요합니다.
          </p>

          <p className="mt-1 text-sm text-red-600">
            {error}
          </p>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading || isMutating}
            className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            다시 불러오기
          </button>
        </div>
      )}

      {/* Loading */}

      {isLoading && (
        <div
          role="status"
          className="flex items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600"
        >
          <span
            aria-hidden="true"
            className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"
          />

          즐겨찾기를 불러오는 중입니다.
        </div>
      )}

      {/* Mutation Status */}

      {isMutating && (
        <p
          role="status"
          className="mb-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-700"
        >
          즐겨찾기를 변경하고 있습니다.
        </p>
      )}

      {/* Empty State */}

      {!isLoading &&
        !error &&
        favorites.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <div
              aria-hidden="true"
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-3xl text-red-400"
            >
              ♡
            </div>

            <h2 className="mt-5 text-xl font-bold text-slate-900">
              아직 즐겨찾기가 없습니다.
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
              여행 일정을 작성하면서 마음에
              드는 장소의 하트 버튼을 눌러
              즐겨찾기에 추가해 보세요.
            </p>

            <Link
              href="/trips"
              className="mt-6 inline-flex rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              내 여행으로 이동
            </Link>
          </div>
        )}

      {/* Favorite List */}

      {favorites.length > 0 && (
        <div aria-busy={isLoading || isSearching}>
          <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  저장된 장소
                </p>

                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {favorites.length}개
                </p>
              </div>

              <div className="w-full sm:max-w-sm">
                <label
                  htmlFor="favorite-search"
                  className="sr-only"
                >
                  즐겨찾기 검색
                </label>

                <input
                  id="favorite-search"
                  type="search"
                  value={query}
                  onChange={(event) =>
                    setQuery(event.target.value)
                  }
                  placeholder="장소 이름, 주소, 카테고리 검색"
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>
          </div>

          {error && (
            <p className="mb-4 text-sm text-slate-500">
              아래 목록은 마지막으로 확인한
              데이터이며 최신 상태와 다를 수
              있습니다.
            </p>
          )}

          {/* Search Loading */}

          {isSearching && (
            <div
              role="status"
              className="flex items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600"
            >
              <span
                aria-hidden="true"
                className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"
              />

              장소 정보를 검색하고 있습니다.
            </div>
          )}

          {/* Partial Failure */}

          {!isSearching && failedCount > 0 && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4"
            >
              <p className="text-sm text-amber-700">
                {failedCount}개 장소의 정보를
                불러오지 못했습니다.
              </p>

              <button
                type="button"
                onClick={retry}
                className="mt-2 text-sm font-semibold text-amber-700 underline"
              >
                다시 시도
              </button>
            </div>
          )}

          {!isSearching && (
            <>
              <p className="mb-4 text-sm text-slate-500">
                전체 {favorites.length}개 중{" "}
                {filteredFavorites.length}개 표시
              </p>

              {filteredFavorites.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
                  <h2 className="font-semibold text-slate-900">
                    확인 가능한 검색 결과가 없습니다.
                  </h2>

                  <p className="mt-2 text-sm text-slate-500">
                    다른 검색어로 다시 검색해 주세요.
                  </p>

                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="mt-4 text-sm font-semibold text-blue-600 hover:underline"
                  >
                    검색어 초기화
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredFavorites.map(
                    (favorite) => (
                      <FavoriteCard
                        key={favorite.id}
                        favorite={favorite}
                      />
                    ),
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}