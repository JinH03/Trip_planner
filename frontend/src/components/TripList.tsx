"use client";

import { useEffect, useState } from "react";

import TripCard from "@/components/TripCard";
import TripCreateForm from "@/components/TripCreateForm";
import TripListSkeleton from "@/components/TripListSkeleton";

import ErrorState from "@/components/ui/ErrorState";
import EmptyState from "@/components/ui/EmptyState";
import StatusMessage from "@/components/ui/StatusMessage";

import { getTrips } from "@/lib/trip";

import {
  getApiErrorMessage,
  isRetryableError,
} from "@/utils/error";

import type { TripResponse } from "@/types/trip";

interface TripListError {
  message: string;
  retryable: boolean;
}

const PRIMARY_BUTTON_CLASS = `
  inline-flex min-h-11
  items-center justify-center
  rounded-lg bg-blue-600
  px-5 py-3
  text-sm font-semibold text-white
  shadow-sm transition
  hover:bg-blue-700
  focus-visible:outline-2
  focus-visible:outline-offset-2
  focus-visible:outline-blue-600
  disabled:cursor-not-allowed
  disabled:opacity-50
`;

export default function TripList() {
  const [trips, setTrips] =
    useState<TripResponse[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<TripListError | null>(null);

  const [retryCount, setRetryCount] =
    useState(0);

  const [showCreateForm, setShowCreateForm] =
    useState(false);

  const [success, setSuccess] =
    useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadTrips() {
      try {
        const data = await getTrips();

        if (!cancelled) {
          setTrips(data);
          setError(null);
        }
      } catch (err) {
        if (cancelled) {
          return;
        }

        setError({
          message: getApiErrorMessage(
            err,
            "여행 목록을 불러오지 못했습니다. 서버 연결을 확인해 주세요.",
          ),

          retryable: isRetryableError(err),
        });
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
    if (loading) {
      return;
    }

    setError(null);
    setLoading(true);

    setRetryCount(
      (previous) => previous + 1,
    );
  }

  function handleOpenCreateForm() {
    if (loading || error) {
      return;
    }

    setSuccess("");
    setShowCreateForm(true);
  }

  function handleCloseCreateForm() {
    setShowCreateForm(false);
  }

  function handleTripCreated(
    trip: TripResponse,
  ) {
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
    <section
      className="
        mx-auto w-full max-w-6xl
        px-4 py-8
        sm:px-6 sm:py-12
        lg:px-8
      "
    >
      {/* Page Header */}
      <header
        className="
          mb-8 flex flex-col gap-4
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
            내 여행
          </h1>

          <p
            className="
              mt-2 text-sm
              leading-relaxed
              text-slate-600
              sm:text-base
            "
          >
            나의 여행 계획과 일정을 관리하세요.
          </p>
        </div>

        {!showCreateForm &&
          !loading &&
          !error && (
            <button
              type="button"
              onClick={handleOpenCreateForm}
              className={`
                w-full shrink-0 sm:w-auto
                ${PRIMARY_BUTTON_CLASS}
              `}
            >
              + 새 여행
            </button>
          )}
      </header>

      {/* Success Message */}
      {success && (
        <StatusMessage
          variant="success"
          message={success}
          onDismiss={() => setSuccess("")}
          className="mb-6"
        />
      )}

      {/* Create Trip Form */}
      {showCreateForm && (
        <TripCreateForm
          onCreated={handleTripCreated}
          onCancel={handleCloseCreateForm}
        />
      )}

      {/* Trip List Content */}
      <div aria-busy={loading}>
        {/* Loading State */}
        {loading ? (
          <TripListSkeleton count={6} />
        ) : error ? (
          /* Error State */
          <ErrorState
            title="여행 목록 조회 실패"
            message={error.message}
            onRetry={
              error.retryable
                ? handleRetry
                : undefined
            }
          />
        ) : trips.length === 0 ? (
          /* Empty State */
          <EmptyState
            title="아직 등록된 여행이 없습니다."
            description="새로운 여행 계획을 만들어 보세요."
            icon="🧳"
            size="lg"
            action={
              !showCreateForm ? (
                <button
                  type="button"
                  onClick={handleOpenCreateForm}
                  className={PRIMARY_BUTTON_CLASS}
                >
                  첫 여행 만들기
                </button>
              ) : null
            }
          />
        ) : (
          /* Data State */
          <>
            <p
              role="status"
              className="
                mb-5 text-sm
                font-medium text-slate-600
              "
            >
              전체 여행 {trips.length}개
            </p>

            <div
              className="
                grid grid-cols-1 gap-6
                sm:grid-cols-2
                lg:grid-cols-3
              "
            >
              {trips.map((trip) => (
                <TripCard
                  key={trip.id}
                  trip={trip}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}