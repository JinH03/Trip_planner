
"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";

import { updateTrip } from "@/lib/trip";
import { ApiError } from "@/lib/api";

import type {
  TripDetailResponse,
  TripUpdateRequest,
} from "@/types/trip";

interface TripEditFormProps {
  trip: TripDetailResponse;
  onUpdated: () => void;
  onCancel: () => void;
}

export default function TripEditForm({
  trip,
  onUpdated,
  onCancel,
}: TripEditFormProps) {
  const [title, setTitle] = useState(trip.title);

  const [destination, setDestination] =
    useState(trip.destination);

  const [startDate, setStartDate] =
    useState(trip.start_date);

  const [endDate, setEndDate] =
    useState(trip.end_date);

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

  const hasChanges =
    title.trim() !== trip.title ||
    destination.trim() !== trip.destination ||
    startDate !== trip.start_date ||
    endDate !== trip.end_date;

  const datesChanged =
    startDate !== trip.start_date ||
    endDate !== trip.end_date;

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (submitting.current || !hasChanges) {
      return;
    }

    setError("");

    if (!title.trim() || !destination.trim()) {
      setError("제목과 목적지를 입력해 주세요.");
      return;
    }

    if (
      title.trim().length > 200 ||
      destination.trim().length > 200
    ) {
      setError(
        "제목과 목적지는 200자 이하여야 합니다.",
      );
      return;
    }

    if (!startDate || !endDate) {
      setError(
        "시작일과 종료일을 입력해 주세요.",
      );
      return;
    }

    if (endDate < startDate) {
      setError(
        "종료일은 시작일보다 빠를 수 없습니다.",
      );
      return;
    }

    if (
      datesChanged &&
      !window.confirm(
        "여행 기간을 변경하면 기존 날짜 및 일정에 영향을 줄 수 있습니다. 계속하시겠습니까?",
      )
    ) {
      return;
    }

    const data: TripUpdateRequest = {
      title: title.trim(),
      destination: destination.trim(),
      start_date: startDate,
      end_date: endDate,
    };

    submitting.current = true;
    setLoading(true);

    try {
      await updateTrip(trip.id, data);

      onUpdated();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(
          "여행 수정 결과를 확인하지 못했습니다. 서버 연결 및 최신 여행 정보를 확인해 주세요.",
        );
      }
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-2xl font-bold text-slate-900">
        ✏️ 여행 수정
      </h2>

      <p className="mt-2 text-sm text-slate-500">
        여행 계획을 변경할 수 있습니다.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-5"
      >
        <div>
          <label
            htmlFor="edit-title"
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            여행 제목
          </label>

          <input
            id="edit-title"
            type="text"
            value={title}
            onChange={(event) =>
              setTitle(event.target.value)
            }
            maxLength={200}
            required
            disabled={loading}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 disabled:bg-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor="edit-destination"
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            목적지
          </label>

          <input
            id="edit-destination"
            type="text"
            value={destination}
            onChange={(event) =>
              setDestination(event.target.value)
            }
            maxLength={200}
            required
            disabled={loading}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 disabled:bg-slate-100"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="edit-start-date"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              시작일
            </label>

            <input
              id="edit-start-date"
              type="date"
              value={startDate}
              onChange={(event) =>
                setStartDate(event.target.value)
              }
              required
              disabled={loading}
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 disabled:bg-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="edit-end-date"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              종료일
            </label>

            <input
              id="edit-end-date"
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(event) =>
                setEndDate(event.target.value)
              }
              required
              disabled={loading}
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 disabled:bg-slate-100"
            />
          </div>
        </div>

        {duration > 0 && (
          <div className="rounded-lg bg-blue-50 p-4 text-sm font-semibold text-blue-700">
            여행 기간:{" "}
            {duration === 1
              ? "당일 여행"
              : `${duration - 1}박 ${duration}일`}
          </div>
        )}

        {datesChanged && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            여행 기간을 변경하면 기존 날짜 및
            일정에 영향을 줄 수 있습니다.
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        {!hasChanges && (
          <p className="text-sm text-slate-500">
            변경된 내용이 없습니다.
          </p>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="flex-1 rounded-lg border border-slate-300 px-4 py-3 font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            취소
          </button>

          <button
            type="submit"
            disabled={loading || !hasChanges}
            className="flex-[2] rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "저장 중..."
              : "변경 사항 저장"}
          </button>
        </div>
      </form>
    </section>
  );
}
