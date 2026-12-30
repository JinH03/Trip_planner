"use client";
import TripDetailMap from "@/components/TripDetailMap";
import Link from "next/link";
import { useEffect, useState } from "react";

import TripEditForm from "@/components/TripEditForm";
import TripDeleteButton from "@/components/TripDeleteButton";
import TripDayCard from "@/components/TripDayCard";

import { getTripDetail } from "@/lib/trip";
import { ApiError } from "@/lib/api";

import type {
  TripDetailResponse,
} from "@/types/trip";
const TRIP_MAP_ENABLED =
  process.env.NEXT_PUBLIC_TRIP_MAP_ENABLED ===
  "true";
interface TripDetailProps {
  tripId: number;
}

function formatDate(date: string): string {
  return date.replaceAll("-", ".");
}

function getTripDuration(
  startDate: string,
  endDate: string,
): number {
  return Math.round(
    (Date.parse(endDate) -
      Date.parse(startDate)) /
      86400000,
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
    useState("");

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
    isEditing ||
    isDeleting ||
    refreshing ||
    isScheduleBusy ||
    Boolean(error);

  useEffect(() => {
    let cancelled = false;

    async function loadTrip() {
      try {
        const data = await getTripDetail(tripId);

        if (!cancelled) {
          setTrip(data);
          setError("");
        }
      } catch (err) {
        if (cancelled) {
          return;
        }

        if (err instanceof ApiError) {
          if (err.status === 404) {
            setTrip(null);

            setError(
              "여행을 찾을 수 없거나 접근 권한이 없습니다.",
            );
          } else {
            setError(err.message);
          }
        } else {
          setError(
            "여행 정보를 불러오지 못했습니다. 서버 연결을 확인해 주세요.",
          );
        }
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
    setError("");

    if (trip) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setRetryCount(
      (previous) => previous + 1,
    );
  }

  function handleUpdated() {
    setIsEditing(false);

    setSuccess(
      "여행 정보가 성공적으로 수정되었습니다.",
    );

    handleRetry();
  }

  function handleScheduleChanged() {
    setSuccess(
      "여행 일정이 성공적으로 반영되었습니다.",
    );

    handleRetry();
  }

  function handleEdit() {
    if (isTripBusy) {
      return;
    }

    setSuccess("");
    setIsEditing(true);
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
    } else {
      setActiveDayId((previous) =>
        previous === dayId
          ? null
          : previous,
      );
    }
  }

  const duration = trip
    ? getTripDuration(
        trip.start_date,
        trip.end_date,
      )
    : 0;

  return (
    <section className="mx-auto max-w-5xl px-6 py-12">
      <Link
        href="/trips"
        className="mb-6 inline-flex text-sm font-medium text-slate-500 transition hover:text-blue-600"
      >
        ← 내 여행 목록으로
      </Link>

      {success && !error && (
        <div
          role="status"
          className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700"
        >
          {success}
        </div>
      )}

      {refreshing && (
        <div
          role="status"
          className="mb-6 flex items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm font-medium text-blue-700"
        >
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />

          최신 여행 정보를 불러오고 있습니다...
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-5">
          <p
            role="alert"
            className="font-medium text-red-700"
          >
            {error}
          </p>

          {trip && (
            <p className="mt-2 text-sm text-red-600">
              현재 표시된 정보가 최신 상태가 아닐 수
              있습니다. 다시 조회해 주세요.
            </p>
          )}

          <button
            type="button"
            onClick={handleRetry}
            disabled={loading || refreshing}
            className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            다시 시도
          </button>
        </div>
      )}

      {loading ? (
        <div
          role="status"
          className="py-20 text-center"
        >
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />

          <p className="text-slate-500">
            여행 정보를 불러오고 있습니다...
          </p>
        </div>
      ) : trip ? (
        <>
          {isEditing ? (
            <TripEditForm
              trip={trip}
              onUpdated={handleUpdated}
              onCancel={() => setIsEditing(false)}
            />
          ) : (
            <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <span
                  aria-hidden="true"
                  className="text-4xl"
                >
                  ✈️
                </span>

                <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700">
                  {duration === 1
                    ? "당일 여행"
                    : `${duration - 1}박 ${duration}일`}
                </span>
              </div>

              <h1 className="mt-5 break-words text-3xl font-bold text-slate-900">
                {trip.title}
              </h1>

              <div className="mt-5 space-y-3 text-slate-600">
                <p className="break-words">
                  📍 {trip.destination}
                </p>

                <p>
                  📅 {formatDate(trip.start_date)}
                  {" ~ "}
                  {formatDate(trip.end_date)}
                </p>
              </div>

              <div className="mt-6 space-y-4 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={handleEdit}
                  disabled={isTripBusy}
                  className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  ✏️ 여행 수정
                </button>

                <TripDeleteButton
                  tripId={trip.id}
                  tripTitle={trip.title}
                  disabled={
                    isScheduleBusy ||
                    refreshing ||
                    Boolean(error)
                  }
                  onDeletingChange={setIsDeleting}
                />
              </div>

              {isScheduleBusy && (
                <p className="mt-4 text-sm text-slate-500">
                  일정 작업을 완료하거나 취소한 후
                  여행 정보를 변경할 수 있습니다.
                </p>
              )}
            </article>
          )}
          {TRIP_MAP_ENABLED && (
            <TripDetailMap trip={trip} />
          )}
          <section
            aria-busy={refreshing}
            className="mt-10"
          >
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-900">
                여행 일정
              </h2>

              <span className="text-sm text-slate-500">
                전체 {trip.days.length}일
              </span>
            </div>

            {trip.days.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <p className="text-slate-500">
                  등록된 여행 날짜가 없습니다.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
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
                      Boolean(error) ||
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