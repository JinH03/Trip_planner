
"use client";

import Link from "next/link";

import { useEffect, useState } from "react";

import TripEditForm from "@/components/TripEditForm";
import TripDeleteButton from "@/components/TripDeleteButton";

import { getTripDetail } from "@/lib/trip";
import { ApiError } from "@/lib/api";

import type {
  TripDetailResponse,
} from "@/types/trip";

interface TripDetailProps {
  tripId: number;
}

function formatDate(date: string): string {
  return date.replaceAll("-", ".");
}

function formatTime(
  time: string | null,
): string {
  return time ? time.slice(0, 5) : "미정";
}

function getTripDuration(
  startDate: string,
  endDate: string,
): number {
  return (
    Math.round(
      (Date.parse(endDate) -
        Date.parse(startDate)) /
        86400000,
    ) + 1
  );
}

export default function TripDetail({
  tripId,
}: TripDetailProps) {
  const [trip, setTrip] =
    useState<TripDetailResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const [isEditing, setIsEditing] =
    useState(false);

  const [isDeleting, setIsDeleting] =
    useState(false);

  const [success, setSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadTrip() {
      try {
        const data = await getTripDetail(tripId);

        if (!cancelled) {
          setTrip(data);
        }
      } catch (err) {
        if (cancelled) {
          return;
        }

        if (err instanceof ApiError) {
          if (err.status === 404) {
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
    setLoading(true);
    setRetryCount((previous) => previous + 1);
  }

  function handleUpdated() {
    setIsEditing(false);

    setSuccess(
      "여행 정보가 성공적으로 수정되었습니다.",
    );

    handleRetry();
  }

  function handleEdit() {
    if (isDeleting) {
      return;
    }

    setSuccess("");
    setIsEditing(true);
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

      {success && (
        <div
          role="status"
          className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700"
        >
          {success}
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
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
          <p
            role="alert"
            className="font-medium text-red-700"
          >
            {error}
          </p>

          <button
            type="button"
            onClick={handleRetry}
            className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
          >
            다시 시도
          </button>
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
                  disabled={isDeleting}
                  className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  ✏️ 여행 수정
                </button>

                <TripDeleteButton
                  tripId={trip.id}
                  tripTitle={trip.title}
                  onDeletingChange={setIsDeleting}
                />
              </div>
            </article>
          )}

          <section className="mt-10">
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
                  <article
                    key={day.id}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center gap-4">
                      <span className="rounded-lg bg-blue-50 px-4 py-3 text-sm font-bold text-blue-700">
                        DAY {day.day_number}
                      </span>

                      <div>
                        <h3 className="font-bold text-slate-900">
                          {formatDate(day.date)}
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                          일정 {day.schedules.length}개
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 border-t border-slate-100 pt-5">
                      {day.schedules.length === 0 ? (
                        <p className="py-3 text-sm text-slate-400">
                          등록된 일정이 없습니다.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {day.schedules.map(
                            (schedule) => (
                              <div
                                key={schedule.id}
                                className="rounded-lg bg-slate-50 p-4"
                              >
                                <p className="font-semibold text-slate-900">
                                  {schedule.title}
                                </p>

                                <p className="mt-2 text-sm text-slate-500">
                                  🕒{" "}
                                  {formatTime(
                                    schedule.start_time,
                                  )}
                                  {" ~ "}
                                  {formatTime(
                                    schedule.end_time,
                                  )}
                                </p>

                                {schedule.place && (
                                  <p className="mt-2 break-words text-sm text-slate-600">
                                    📍 {schedule.place}
                                  </p>
                                )}

                                {schedule.memo && (
                                  <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-500">
                                    {schedule.memo}
                                  </p>
                                )}
                              </div>
                            ),
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}
    </section>
  );
}
