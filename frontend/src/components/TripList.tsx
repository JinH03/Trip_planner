
"use client";

import { useEffect, useState } from "react";

import TripCard from "@/components/TripCard";
import TripCreateForm from "@/components/TripCreateForm";

import { getTrips } from "@/lib/trip";
import { ApiError } from "@/lib/api";

import type { TripResponse } from "@/types/trip";

export default function TripList() {
  const [trips, setTrips] =
    useState<TripResponse[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const [showCreateForm, setShowCreateForm] =
    useState(false);

  const [success, setSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadTrips() {
      try {
        const data = await getTrips();

        if (!cancelled) {
          setTrips(data);
        }
      } catch (err) {
        if (cancelled) {
          return;
        }

        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError(
            "여행 목록을 불러오지 못했습니다. 서버 연결을 확인해 주세요.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadTrips();

    return () => {
      cancelled = true;
    };
  }, [retryCount]);

  function handleRetry() {
    setError("");
    setLoading(true);
    setRetryCount((previous) => previous + 1);
  }

  function handleOpenCreateForm() {
    setSuccess("");
    setShowCreateForm(true);
  }

  function handleTripCreated(trip: TripResponse) {
    setTrips((previous) => [
      trip,
      ...previous.filter(
        (item) => item.id !== trip.id,
      ),
    ]);

    setShowCreateForm(false);

    setSuccess(
      `"${trip.title}" 여행이 생성되었습니다.`,
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-6 py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            내 여행
          </h1>

          <p className="mt-2 text-slate-500">
            나의 여행 계획과 일정을 관리하세요.
          </p>
        </div>

        {!showCreateForm && !loading && !error && (
          <button
            type="button"
            onClick={handleOpenCreateForm}
            className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            + 새 여행
          </button>
        )}
      </div>

      {success && (
        <div
          role="status"
          className="mb-6 flex items-center justify-between gap-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
        >
          <p>{success}</p>

          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label="성공 메시지 닫기"
            className="font-semibold"
          >
            ✕
          </button>
        </div>
      )}

      {showCreateForm && (
        <TripCreateForm
          onCreated={handleTripCreated}
          onCancel={() => setShowCreateForm(false)}
        />
      )}

      {loading ? (
        <div
          role="status"
          className="py-20 text-center"
        >
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />

          <p className="text-slate-500">
            여행 목록을 불러오고 있습니다...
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
      ) : trips.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
          <span
            aria-hidden="true"
            className="text-5xl"
          >
            🧳
          </span>

          <h2 className="mt-5 text-xl font-bold text-slate-900">
            아직 등록된 여행이 없습니다.
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            새로운 여행 계획을 만들어 보세요.
          </p>

          {!showCreateForm && (
            <button
              type="button"
              onClick={handleOpenCreateForm}
              className="mt-6 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              첫 여행 만들기
            </button>
          )}
        </div>
      ) : (
        <>
          <p className="mb-5 text-sm font-medium text-slate-500">
            전체 여행 {trips.length}개
          </p>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {trips.map((trip) => (
              <TripCard
                key={trip.id}
                trip={trip}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
