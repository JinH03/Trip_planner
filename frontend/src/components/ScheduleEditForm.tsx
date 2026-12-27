"use client";

import { useId, useRef, useState } from "react";
import type { FormEvent } from "react";

import { updateSchedule } from "@/lib/schedule";
import { ApiError } from "@/lib/api";
import {
  findScheduleConflict,
  getScheduleErrorMessage,
} from "@/utils/schedule";
import type {
  ScheduleResponse,
  ScheduleUpdateRequest,
} from "@/types/schedule";

interface ScheduleEditFormProps {
  schedule: ScheduleResponse;
  schedules: ScheduleResponse[];
  onUpdated: () => void;
  onCancel: () => void;
}

export default function ScheduleEditForm({
  schedule,
  schedules,
  onUpdated,
  onCancel,
}: ScheduleEditFormProps) {
  const formId = useId();

  const initialStartTime =
    schedule.start_time?.slice(0, 5) ?? "";

  const initialEndTime =
    schedule.end_time?.slice(0, 5) ?? "";

  const [title, setTitle] =
    useState(schedule.title);

  const [startTime, setStartTime] =
    useState(initialStartTime);

  const [endTime, setEndTime] =
    useState(initialEndTime);

  const [place, setPlace] =
    useState(schedule.place ?? "");

  const [memo, setMemo] =
    useState(schedule.memo ?? "");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const submitting = useRef(false);

  const hasChanges =
    title.trim() !== schedule.title ||
    startTime !== initialStartTime ||
    endTime !== initialEndTime ||
    place.trim() !== (schedule.place ?? "") ||
    memo.trim() !== (schedule.memo ?? "");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (submitting.current || !hasChanges) {
      return;
    }

    setError("");

    if (!title.trim()) {
      setError("일정 제목을 입력해 주세요.");
      return;
    }

    if (title.trim().length > 200) {
      setError("제목은 200자 이하여야 합니다.");
      return;
    }

    if (place.trim().length > 200) {
      setError("장소는 200자 이하여야 합니다.");
      return;
    }

    if (memo.trim().length > 500) {
      setError("메모는 500자 이하여야 합니다.");
      return;
    }

    const nextStartTime =
      startTime === initialStartTime
        ? schedule.start_time
        : startTime
          ? `${startTime}:00`
          : null;

    const nextEndTime =
      endTime === initialEndTime
        ? schedule.end_time
        : endTime
          ? `${endTime}:00`
          : null;

    if (
      nextStartTime &&
      nextEndTime &&
      nextEndTime <= nextStartTime
    ) {
      setError(
        "종료 시간은 시작 시간보다 늦어야 합니다.",
      );
      return;
    }
const conflict = findScheduleConflict(
  schedules,
  nextStartTime,
  nextEndTime,
  schedule.id,
);

if (conflict) {
  setError(
    `"${conflict.title}" 일정과 시간이 겹칩니다.`,
  );

  return;
}
    const data: ScheduleUpdateRequest = {
      title: title.trim(),
      start_time: nextStartTime,
      end_time: nextEndTime,
      place: place.trim() || null,
      place_id:
        place.trim() === (schedule.place ?? "")
          ? schedule.place_id
          : null,
      memo: memo.trim() || null,
      order_index: schedule.order_index,
    };

    submitting.current = true;
    setLoading(true);

    try {
      await updateSchedule(
        schedule.trip_day_id,
        schedule.id,
        data,
      );

      onUpdated();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(
            getScheduleErrorMessage(err.message),
        );
      } else {
        setError(
          "일정 수정 결과를 확인하지 못했습니다. 최신 일정 정보를 확인해 주세요.",
        );
      }
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl border border-blue-200 bg-blue-50 p-5">
      <h4 className="mb-5 font-bold text-slate-900">
        ✏️ 일정 수정
      </h4>

      <form
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        <div>
          <label
            htmlFor={`${formId}-title`}
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            일정 제목 *
          </label>

          <input
            id={`${formId}-title`}
            type="text"
            value={title}
            onChange={(event) =>
              setTitle(event.target.value)
            }
            maxLength={200}
            required
            disabled={loading}
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`${formId}-start`}
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              시작 시간
            </label>

            <input
              id={`${formId}-start`}
              type="time"
              value={startTime}
              onChange={(event) =>
                setStartTime(event.target.value)
              }
              disabled={loading}
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3"
            />
          </div>

          <div>
            <label
              htmlFor={`${formId}-end`}
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              종료 시간
            </label>

            <input
              id={`${formId}-end`}
              type="time"
              value={endTime}
              onChange={(event) =>
                setEndTime(event.target.value)
              }
              disabled={loading}
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor={`${formId}-place`}
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            장소
          </label>

          <input
            id={`${formId}-place`}
            type="text"
            value={place}
            onChange={(event) =>
              setPlace(event.target.value)
            }
            maxLength={200}
            disabled={loading}
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label
            htmlFor={`${formId}-memo`}
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            메모
          </label>

          <textarea
            id={`${formId}-memo`}
            value={memo}
            onChange={(event) =>
              setMemo(event.target.value)
            }
            maxLength={500}
            rows={3}
            disabled={loading}
            className="w-full resize-y rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500"
          />

          <p className="mt-1 text-right text-xs text-slate-500">
            {memo.length}/500
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
          >
            {error}
          </p>
        )}

        {!hasChanges && (
          <p className="text-sm text-slate-500">
            변경된 내용이 없습니다.
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-600 disabled:opacity-50"
          >
            취소
          </button>

          <button
            type="submit"
            disabled={loading || !hasChanges}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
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