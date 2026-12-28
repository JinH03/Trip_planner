"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import PlaceSearchCard from "@/components/PlaceSearchCard";

import { searchPlaces } from "@/lib/place";
import { ApiError } from "@/lib/api";

import type {
  PlaceSearchResult,
} from "@/types/place";

interface PlaceSearchProps {
  tripId?: number;
  disabled?: boolean;
  onSelect: (place: PlaceSearchResult) => void;
}

export default function PlaceSearch({
  tripId,
  disabled = false,
  onSelect,
}: PlaceSearchProps) {
  const searchId = useId();

  const [query, setQuery] = useState("");

  const [results, setResults] =
    useState<PlaceSearchResult[]>([]);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [hasSearched, setHasSearched] =
    useState(false);

  const [searchedQuery, setSearchedQuery] =
    useState("");

  const controllerRef =
    useRef<AbortController | null>(null);

  const requestIdRef = useRef(0);

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
      controllerRef.current?.abort();
    };
  }, []);

  function handleCancelSearch() {
    requestIdRef.current += 1;

    controllerRef.current?.abort();
    controllerRef.current = null;

    setLoading(false);
    setResults([]);
    setHasSearched(false);
    setError("");
    setSearchedQuery("");
  }

  async function handleSearch() {
    if (disabled || loading) {
      return;
    }

    const keyword = query.trim();

    if (!keyword) {
      setError("검색어를 입력해 주세요.");
      return;
    }

    if (keyword.length > 100) {
      setError(
        "검색어는 100자 이하여야 합니다.",
      );
      return;
    }

    controllerRef.current?.abort();

    const controller = new AbortController();

    controllerRef.current = controller;

    const requestId = ++requestIdRef.current;

    setLoading(true);
    setError("");
    setResults([]);
    setHasSearched(false);
    setSearchedQuery(keyword);

    try {
      const signal = AbortSignal.any([
        controller.signal,
        AbortSignal.timeout(40000),
      ]);

      const data = await searchPlaces(
        {
          query: keyword,
          trip_id: tripId,
        },
        signal,
      );

      if (
        requestId !== requestIdRef.current ||
        controller.signal.aborted
      ) {
        return;
      }

      setResults(data);
      setHasSearched(true);
    } catch (err) {
      if (
        requestId !== requestIdRef.current ||
        controller.signal.aborted
      ) {
        return;
      }

      if (err instanceof ApiError) {
        switch (err.status) {
          case 401:
            setError("로그인이 필요합니다.");
            break;

          case 403:
            setError(
              "장소 검색 권한이 없습니다.",
            );
            break;

          case 404:
            setError(
              "여행 정보를 찾을 수 없습니다.",
            );
            break;

          case 429:
            setError(
              "검색 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
            );
            break;

          case 502:
          case 503:
            setError(
              "외부 장소 검색 서비스를 이용할 수 없습니다. 잠시 후 다시 시도해 주세요.",
            );
            break;

          case 504:
            setError(
              "외부 장소 검색 응답 시간이 초과되었습니다.",
            );
            break;

          default:
            setError(err.message);
        }
      } else if (
        err instanceof Error &&
        err.name === "TimeoutError"
      ) {
        setError(
          "검색 응답 시간이 초과되었습니다. 다시 시도해 주세요.",
        );
      } else {
        setError(
          "장소 검색에 실패했습니다. 서버 연결을 확인해 주세요.",
        );
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
        controllerRef.current = null;
      }
    }
  }

  function handleSelect(
    place: PlaceSearchResult,
  ) {
    if (disabled || loading) {
      return;
    }

    onSelect(place);
  }

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
      <h4 className="font-semibold text-slate-900">
        장소 검색
      </h4>

      <div className="space-y-2">
        <label
          htmlFor={searchId}
          className="block text-sm font-medium text-slate-700"
        >
          장소 이름
        </label>

        <div className="flex flex-wrap gap-2">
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
                void handleSearch();
              }
            }}
            placeholder="예: 서울역, 경복궁"
            maxLength={100}
            disabled={disabled || loading}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:opacity-50"
          />

          <button
            type="button"
            onClick={() => void handleSearch()}
            disabled={disabled || loading}
            className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "검색 중..." : "검색"}
          </button>
        </div>
      </div>

      {loading && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-lg bg-blue-50 p-4"
        >
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />

          <p className="flex-1 text-sm text-blue-700">
            장소를 검색하고 있습니다...
          </p>

          <button
            type="button"
            onClick={handleCancelSearch}
            className="text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            취소
          </button>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
        >
          {error}
        </p>
      )}

      {!loading && !error && hasSearched && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-slate-700">
              &quot;{searchedQuery}&quot; 검색 결과
            </p>

            <span className="text-sm text-slate-500">
              {results.length}개
            </span>
          </div>

          {results.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center">
              <p className="text-sm text-slate-500">
                검색 결과가 없습니다.
              </p>

              <p className="mt-2 text-xs text-slate-400">
                다른 장소 이름으로 검색해 주세요.
              </p>
            </div>
          ) : (
            <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
              {results.map((place, index) => (
                <PlaceSearchCard
                  key={`${place.external_place_id ?? place.name}-${index}`}
                  place={place}
                  disabled={disabled}
                  onSelect={handleSelect}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {!loading && !error && !hasSearched && (
        <p className="text-center text-sm text-slate-400">
          장소 이름을 입력하고 검색해 주세요.
        </p>
      )}
    </section>
  );
}