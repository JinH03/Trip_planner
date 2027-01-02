"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import TripEditForm from "@/components/TripEditForm";
import TripDeleteButton from "@/components/TripDeleteButton";
import TripDayCard from "@/components/TripDayCard";
import TripDetailMap from "@/components/TripDetailMap";

import LoadingState from "@/components/ui/LoadingState";
import ErrorState from "@/components/ui/ErrorState";
import EmptyState from "@/components/ui/EmptyState";
import StatusMessage from "@/components/ui/StatusMessage";

import { getTripDetail } from "@/lib/trip";
import { ApiError } from "@/lib/api";

import {
  getApiErrorMessage,
  isRetryableError,
} from "@/utils/error";

import type { TripDetailResponse } from "@/types/trip";

const TRIP_MAP_ENABLED =
  process.env.NEXT_PUBLIC_TRIP_MAP_ENABLED === "true";

interface TripDetailProps {
  tripId: number;
}

interface TripDetailError {
  message: string;
  retryable: boolean;
}

function formatDate(date: string): string {
  return date.replaceAll("-", ".");
}

function getTripDuration(
  startDate: string,
  endDate: string,
): number {
  const start = Date.parse(startDate);
  const end = Date.parse(endDate);

  return Math.round(
    (end - start) / 86_400_000,
  ) + 1;
}

export default function TripDetail({
  tripId,
}: TripDetailProps) {
  const [trip, setTrip] =
    useState<TripDetailResponse | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState<TripDetailError | null>(null);

  const [retryCount, setRetryCount] =
    useState(0);

  const [isEditing, setIsEditing] =
    useState(false);

  const [isDeleting, setIsDeleting] =
    useState(false);

  const [activeDayId, setActiveDayId] =
    useState<number | null>(null);

  const [success, setSuccess] =
    useState("");

  const isScheduleBusy =
    activeDayId !== null;

  const isTripBusy =
    loading ||
    refreshing ||
    isEditing ||
    isDeleting ||
    isScheduleBusy ||
    error !== null;

  useEffect(() => {
    let cancelled = false;

    async function loadTrip() {
      try {
        const data =
          await getTripDetail(tripId);

        if (cancelled) {
          return;
        }

        setTrip(data);
        setError(null);
      } catch (err) {
        if (cancelled) {
          return;
        }

        if (
          err instanceof ApiError &&
          [401, 403, 404].includes(err.status)
        ) {
          setTrip(null);
          setSuccess("");
          setIsEditing(false);

          setError({
            message:
              err.status === 404
                ? "여행이 존재하지 않거나 접근 권한이 없습니다."
                : getApiErrorMessage(err),

            retryable: false,
          });

          return;
        }

        setError({
          message: getApiErrorMessage(
            err,
            "여행 정보를 불러오지 못했습니다. 서버 연결을 확인해 주세요.",
          ),

          retryable: isRetryableError(err),
        });
      } finally {
        if (!cancelled) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    }

    void loadTrip();

    return () => {
      cancelled = true;
    };
  }, [tripId, retryCount]);

  function handleRetry() {
    if (loading || refreshing) {
      return;
    }

    setError(null);

    if (trip) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setRetryCount(
      (previous) => previous + 1,
    );
  }

  function handleEdit() {
    if (isTripBusy) {
      return;
    }

    setSuccess("");
    setIsEditing(true);
  }

  function handleUpdated() {
    setIsEditing(false);

    setSuccess(
      "여행 정보가 수정되었습니다.",
    );

    handleRetry();
  }

  function handleScheduleChanged() {
    setSuccess(
      "여행 일정이 변경되었습니다.",
    );

    handleRetry();
  }

  function handleDayBusyChange(
    dayId: number,
    busy: boolean,
  ) {
    if (busy) {
      setSuccess("");

      setActiveDayId(
        (previous) => previous ?? dayId,
      );

      return;
    }

    setActiveDayId((previous) =>
      previous === dayId
        ? null
        : previous,
    );
  }

  const duration = trip
    ? getTripDuration(
        trip.start_date,
        trip.end_date,
      )
    : 0;

  return (
    <section
      className="
        mx-auto w-full max-w-5xl
        px-4 py-8
        sm:px-6 sm:py-12
        lg:px-8
      "
    >
      {/* Back Link */}
      <Link
        href="/trips"
        className="
          mb-6 inline-flex min-h-11
          items-center rounded-md
          text-sm font-semibold
          text-blue-600
          hover:text-blue-700
          focus-visible:outline-2
          focus-visible:outline-offset-2
          focus-visible:outline-blue-600
        "
      >
        ← 내 여행으로 돌아가기
      </Link>

      {/* Success Message */}
      {success && !error && (
        <StatusMessage
          variant="success"
          message={success}
          onDismiss={() => setSuccess("")}
          className="mb-6"
        />
      )}

      {/* Refreshing State */}
      {refreshing && (
        <StatusMessage
          variant="info"
          message="최신 여행 정보를 불러오고 있습니다..."
          loading
          className="mb-6"
        />
      )}

      {/* Error State */}
      {error && (
        <ErrorState
          title="여행 정보 조회 실패"
          message={error.message}
          layout={trip ? "inline" : "block"}
          description={
            trip
              ? "현재 표시된 정보가 최신 상태가 아닐 수 있습니다. 정보를 다시 불러오기 전까지 변경 작업이 제한됩니다."
              : undefined
          }
          onRetry={
            error.retryable || trip
              ? handleRetry
              : undefined
          }
          retrying={loading || refreshing}
          className="mb-6"
        />
      )}

      {/* Initial Loading */}
      {loading ? (
        <LoadingState
          message="여행 정보를 불러오는 중입니다..."
          size="lg"
          className="min-h-64"
        />
      ) : trip ? (
        <>
          {/* Trip Information */}
          {isEditing ? (
            <TripEditForm
              trip={trip}
              onUpdated={handleUpdated}
              onCancel={() =>
                setIsEditing(false)
              }
            />
          ) : (
            <article
              className="
                rounded-2xl
                border border-slate-200
                bg-white p-5 shadow-sm
                sm:p-8
              "
            >
              <div
                className="
                  flex items-center
                  justify-between gap-4
                "
              >
                <span
                  aria-hidden="true"
                  className="text-4xl"
                >
                  ✈️
                </span>

                <span
                  className="
                    shrink-0 rounded-full
                    bg-blue-50 px-4 py-2
                    text-sm font-semibold
                    text-blue-700
                  "
                >
                  {duration > 1
                    ? `${duration - 1}박 ${duration}일`
                    : "당일 여행"}
                </span>
              </div>

              <h1
                className="
                  mt-5 break-words
                  text-2xl font-bold
                  text-slate-900
                  sm:text-3xl
                "
              >
                {trip.title}
              </h1>

              <div
                className="
                  mt-4 space-y-3
                  text-sm text-slate-600
                  sm:text-base
                "
              >
                <p className="break-words">
                  <span aria-hidden="true">
                    📍
                  </span>{" "}
                  {trip.destination}
                </p>

                <p>
                  <span aria-hidden="true">
                    📅
                  </span>{" "}
                  {formatDate(trip.start_date)}
                  {" ~ "}
                  {formatDate(trip.end_date)}
                </p>
              </div>

              {/* Trip Actions */}
              <div
                className="
                  mt-6 flex flex-wrap
                  items-center gap-3
                  border-t border-slate-100
                  pt-6
                "
              >
                <button
                  type="button"
                  onClick={handleEdit}
                  disabled={isTripBusy}
                  className="
                    inline-flex min-h-11
                    items-center justify-center
                    rounded-lg bg-blue-600
                    px-5 py-2.5
                    text-sm font-semibold
                    text-white transition
                    hover:bg-blue-700
                    focus-visible:outline-2
                    focus-visible:outline-offset-2
                    focus-visible:outline-blue-600
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                  "
                >
                  여행 수정
                </button>

                <TripDeleteButton
                  tripId={trip.id}
                  tripTitle={trip.title}
                  disabled={
                    isScheduleBusy ||
                    refreshing ||
                    error !== null
                  }
                  onDeletingChange={
                    setIsDeleting
                  }
                />
              </div>

              {isScheduleBusy && (
                <p
                  role="status"
                  className="
                    mt-4 text-sm
                    text-slate-500
                  "
                >
                  일정 변경 작업이 진행 중입니다.
                </p>
              )}
            </article>
          )}

          {/* Trip Map */}
          {TRIP_MAP_ENABLED && (
            <TripDetailMap trip={trip} />
          )}

          {/* Trip Schedule */}
          <section
            aria-busy={refreshing}
            className="mt-10"
          >
            <header
              className="
                mb-6 flex flex-wrap
                items-center
                justify-between gap-3
              "
            >
              <h2
                className="
                  text-xl font-bold
                  text-slate-900
                  sm:text-2xl
                "
              >
                여행 일정
              </h2>

              <span
                className="
                  text-sm
                  text-slate-500
                "
              >
                전체 {trip.days.length}일
              </span>
            </header>

            {trip.days.length === 0 ? (
              <EmptyState
                title="등록된 여행 날짜가 없습니다."
                description="여행 날짜 정보를 확인해 주세요."
                icon="📅"
                size="sm"
                headingLevel={3}
              />
            ) : (
              <div className="space-y-6">
                {trip.days.map((day) => (
                  <TripDayCard
                    key={day.id}
                    day={day}
                    onScheduleChanged={
                      handleScheduleChanged
                    }
                    onBusyChange={(busy) =>
                      handleDayBusyChange(
                        day.id,
                        busy,
                      )
                    }
                    disabled={
                      isEditing ||
                      isDeleting ||
                      refreshing ||
                      error !== null ||
                      (
                        activeDayId !== null &&
                        activeDayId !== day.id
                      )
                    }
                  />
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}
    </section>
  );
}