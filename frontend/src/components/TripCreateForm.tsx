
"use client";

import { useState, useRef } from "react";
import type { FormEvent } from "react";

import { createTrip } from "@/lib/trip";
import { ApiError } from "@/lib/api";

import type { TripResponse } from "@/types/trip";

interface TripCreateFormProps {
  onCreated: (trip: TripResponse) => void;
  onCancel: () => void;
}

export default function TripCreateForm({
  onCreated,
  onCancel,
}: TripCreateFormProps) {
  const [title, setTitle] = useState("");
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submitting = useRef(false);

  const duration =
    startDate && endDate && endDate >= startDate
      ? Math.round(
          (Date.parse(endDate) -
            Date.parse(startDate)) /
            86400000,
        ) + 1
      : 0;

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (submitting.current) {
      return;
    }

    setError("");

    const trimmedTitle = title.trim();
    const trimmedDestination = destination.trim();

    if (
      !trimmedTitle ||
      !trimmedDestination ||
      !startDate ||
      !endDate
    ) {
      setError("모든 항목을 입력해 주세요.");
      return;
    }

    if (
      trimmedTitle.length > 200 ||
      trimmedDestination.length > 200
    ) {
      setError(
        "제목과 목적지는 200자 이하로 입력해 주세요.",
      );
      return;
    }

    if (endDate < startDate) {
      setError(
        "종료일은 시작일보다 빠를 수 없습니다.",
      );
      return;
    }

    submitting.current = true;
    setLoading(true);

    try {
      const trip = await createTrip({
        title: trimmedTitle,
        destination: trimmedDestination,
        start_date: startDate,
        end_date: endDate,
      });

      onCreated(trip);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(
          "여행 생성 요청 결과를 확인하지 못했습니다. 목록을 확인한 후 다시 시도해 주세요.",
        );
      }
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100";

  return (
    <section
      aria-labelledby="create-trip-title"
      className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <h2
        id="create-trip-title"
        className="text-xl font-bold text-slate-900"
      >
        새로운 여행 만들기
      </h2>

      <p className="mt-2 text-sm text-slate-500">
        여행의 기본 정보를 입력해 주세요.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-5"
        aria-busy={loading}
      >
        <div>
          <label
            htmlFor="trip-title"
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            여행 제목
          </label>

          <input
            id="trip-title"
            type="text"
            value={title}
            onChange={(event) =>
              setTitle(event.target.value)
            }
            placeholder="예: 일본 오사카 여행"
            maxLength={200}
            required
            disabled={loading}
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="trip-destination"
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            여행 목적지
          </label>

          <input
            id="trip-destination"
            type="text"
            value={destination}
            onChange={(event) =>
              setDestination(event.target.value)
            }
            placeholder="예: 오사카, 일본"
            maxLength={200}
            required
            disabled={loading}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="trip-start-date"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              시작일
            </label>

            <input
              id="trip-start-date"
              type="date"
              value={startDate}
              onChange={(event) =>
                setStartDate(event.target.value)
              }
              required
              disabled={loading}
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="trip-end-date"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              종료일
            </label>

            <input
              id="trip-end-date"
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(event) =>
                setEndDate(event.target.value)
              }
              required
              disabled={loading}
              className={inputClass}
            />
          </div>
        </div>

        {duration > 0 && (
          <div className="rounded-lg bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700">
            여행 기간:{" "}
            {duration === 1
              ? "당일 여행"
              : `${duration - 1}박 ${duration}일`}
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600"
          >
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            취소
          </button>

          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "생성 중..." : "여행 생성"}
          </button>
        </div>
      </form>
    </section>
  );
}
