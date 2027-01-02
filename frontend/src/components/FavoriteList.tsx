"use client";

import { useState } from "react";
import Link from "next/link";

import FavoriteCard from "@/components/FavoriteCard";

import LoadingState from "@/components/ui/LoadingState";
import ErrorState from "@/components/ui/ErrorState";
import EmptyState from "@/components/ui/EmptyState";
import StatusMessage from "@/components/ui/StatusMessage";

import { useFavorites } from "@/contexts/FavoriteContext";
import { useFavoriteSearch } from "@/hooks/useFavoriteSearch";

const SECONDARY_BUTTON_CLASS = `
  inline-flex min-h-11
  items-center justify-center
  rounded-lg border border-slate-300
  bg-white px-4 py-2.5
  text-sm font-semibold text-slate-700
  transition hover:bg-slate-50
  focus-visible:outline-2
  focus-visible:outline-offset-2
  focus-visible:outline-blue-600
  disabled:cursor-not-allowed
  disabled:opacity-50
`;

const PRIMARY_BUTTON_CLASS = `
  inline-flex min-h-11
  items-center justify-center
  rounded-lg bg-blue-600
  px-5 py-3
  text-sm font-semibold text-white
  transition hover:bg-blue-700
  focus-visible:outline-2
  focus-visible:outline-offset-2
  focus-visible:outline-blue-600
`;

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

  const hasFavorites =
    favorites.length > 0;

  const isBusy =
    isLoading ||
    isMutating ||
    isSearching;

  const hasPartialFailure =
    !isSearching && failedCount > 0;

  function handleRefresh() {
    if (isBusy) {
      return;
    }

    refreshFavorites();
    retry();
  }

  function handleSearchRetry() {
    if (isBusy) {
      return;
    }

    retry();
  }

  function handleResetSearch() {
    setQuery("");
  }

  return (
    <section
      className="
        mx-auto w-full max-w-6xl
        px-4 py-8
        sm:px-6 sm:py-12
        lg:px-8
      "
    >
      {/* Page Header */}
      <header className="mb-8">
        <p
          className="
            text-sm font-semibold
            text-blue-600
          "
        >
          MY FAVORITES
        </p>

        <div
          className="
            mt-2 flex flex-col gap-4
            sm:flex-row
            sm:items-center
            sm:justify-between
          "
        >
          <div className="min-w-0">
            <h1
              className="
                text-2xl font-bold
                text-slate-900
                sm:text-3xl
              "
            >
              즐겨찾기
            </h1>

            <p
              className="
                mt-2 text-sm
                leading-relaxed
                text-slate-600
              "
            >
              저장한 여행 장소를 한곳에서
              관리하세요.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isBusy}
            className={`
              w-full shrink-0 sm:w-auto
              ${SECONDARY_BUTTON_CLASS}
            `}
          >
            {isLoading
              ? "불러오는 중..."
              : "새로고침"}
          </button>
        </div>
      </header>

      {/* Favorite Error */}
      {error && (
        <ErrorState
          title="즐겨찾기 상태 확인이 필요합니다."
          message={error}
          layout={
            hasFavorites
              ? "inline"
              : "block"
          }
          description={
            hasFavorites
              ? "아래 목록은 마지막으로 확인한 데이터이며 최신 상태와 다를 수 있습니다."
              : undefined
          }
          onRetry={handleRefresh}
          retryLabel="다시 불러오기"
          retrying={isLoading}
          disabled={
            isMutating || isSearching
          }
          className="mb-6"
        />
      )}

      {/* Initial Loading */}
      {isLoading && !hasFavorites && (
        <LoadingState
          message="즐겨찾기를 불러오는 중입니다."
          size="lg"
          className="
            min-h-64 rounded-xl
            border border-slate-200
            bg-white
          "
        />
      )}

      {/* Refreshing Existing Favorites */}
      {isLoading && hasFavorites && (
        <StatusMessage
          variant="info"
          message="최신 즐겨찾기 정보를 불러오고 있습니다."
          loading
          className="mb-6"
        />
      )}

      {/* Mutation Status */}
      {isMutating && (
        <StatusMessage
          variant="info"
          message="즐겨찾기를 변경하고 있습니다."
          loading
          className="mb-4"
        />
      )}

      {/* Empty Favorite State */}
      {!isLoading &&
        !error &&
        !hasFavorites && (
          <EmptyState
            title="아직 즐겨찾기가 없습니다."
            description="여행 일정을 작성하면서 마음에 드는 장소의 하트 버튼을 눌러 즐겨찾기에 추가해 보세요."
            icon="♡"
            size="lg"
            action={
              <Link
                href="/trips"
                className={PRIMARY_BUTTON_CLASS}
              >
                내 여행으로 이동
              </Link>
            }
          />
        )}

      {/* Favorite List */}
      {hasFavorites && (
        <>
          {/* Search Panel */}
          <div
            className="
              mb-6 rounded-xl
              border border-slate-200
              bg-white p-4
              sm:p-5
            "
          >
            <div
              className="
                flex flex-col gap-4
                sm:flex-row
                sm:items-center
                sm:justify-between
              "
            >
              <div>
                <p className="text-sm text-slate-500">
                  저장된 장소
                </p>

                <p
                  className="
                    mt-1 text-2xl
                    font-bold text-slate-900
                  "
                >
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
                  className="
                    min-h-11 w-full
                    rounded-lg
                    border border-slate-300
                    px-4 py-3
                    text-sm text-slate-900
                    focus:border-blue-500
                    focus:outline-2
                    focus:outline-offset-2
                    focus:outline-blue-500
                  "
                />
              </div>
            </div>
          </div>

          {/* Search Loading */}
          {isSearching && (
            <LoadingState
              message="장소 정보를 검색하고 있습니다."
              size="md"
              layout="inline"
              className="
                rounded-xl
                border border-slate-200
                bg-white p-8
              "
            />
          )}

          {/* Partial Search Failure */}
          {hasPartialFailure && (
            <StatusMessage
              variant="warning"
              title="일부 장소 조회 실패"
              message={`${failedCount}개 장소의 정보를 불러오지 못했습니다. 현재 확인 가능한 검색 결과만 표시됩니다.`}
              action={
                <button
                  type="button"
                  onClick={handleSearchRetry}
                  disabled={isBusy}
                  className="
                    inline-flex min-h-11
                    items-center justify-center
                    rounded-lg
                    border border-amber-300
                    px-4 py-2
                    text-sm font-semibold
                    transition hover:bg-amber-100
                    focus-visible:outline-2
                    focus-visible:outline-offset-2
                    focus-visible:outline-amber-600
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                  "
                >
                  다시 시도
                </button>
              }
              className="mb-4"
            />
          )}

          {/* Search Result Count */}
          {!isSearching && (
            <p
              role="status"
              className="
                mb-4 text-sm
                text-slate-600
              "
            >
              전체 {favorites.length}개 중{" "}
              {filteredFavorites.length}개 표시
            </p>
          )}

          {/* Search Results */}
          <div
            aria-busy={
              isLoading || isSearching
            }
          >
            {!isSearching && (
              <>
                {filteredFavorites.length === 0 ? (
                  <EmptyState
                    title="확인 가능한 검색 결과가 없습니다."
                    description={
                      hasPartialFailure
                        ? "일부 장소 조회에 실패했습니다. 다시 시도하거나 다른 검색어를 입력해 주세요."
                        : "다른 검색어로 다시 검색해 주세요."
                    }
                    icon="🔍"
                    size="sm"
                    action={
                      <button
                        type="button"
                        onClick={handleResetSearch}
                        className={
                          SECONDARY_BUTTON_CLASS
                        }
                      >
                        검색어 초기화
                      </button>
                    }
                  />
                ) : (
                  <div
                    className="
                      grid grid-cols-1 gap-5
                      sm:grid-cols-2
                      lg:grid-cols-3
                    "
                  >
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
        </>
      )}
    </section>
  );
}