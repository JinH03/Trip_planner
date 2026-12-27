"use client";

import { useId, useRef, useState } from "react";
import type { FormEvent } from "react";

import { createSchedule } from "@/lib/schedule";
import { ApiError } from "@/lib/api";
import {
  findScheduleConflict,
  getScheduleErrorMessage,
} from "@/utils/schedule";

import type {
  ScheduleResponse,
} from "@/types/schedule";
import type {
  ScheduleCreateRequest,
} from "@/types/schedule";

interface ScheduleCreateFormProps {
  tripDayId: number;
  nextOrderIndex: number;
  schedules: ScheduleResponse[];
  onCreated: () => void;
  onCancel: () => void;
}

export default function ScheduleCreateForm({
  tripDayId,
  nextOrderIndex,
  schedules,
  onCreated,
  onCancel,
}: ScheduleCreateFormProps) {
  const formId = useId();

  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [place, setPlace] = useState("");
  const [memo, setMemo] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submitting = useRef(false);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (submitting.current) {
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

    if (
      startTime &&
      endTime &&
      endTime <= startTime
    ) {
      setError(
        "종료 시간은 시작 시간보다 늦어야 합니다.",
      );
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
    const conflict = findScheduleConflict(
    schedules,
    startTime ? `${startTime}:00` : null,
    endTime ? `${endTime}:00` : null,
    );

    if (conflict) {
    setError(
        `"${conflict.title}" 일정과 시간이 겹칩니다.`,
    );

    return;
    }
    const data: ScheduleCreateRequest = {
      title: title.trim(),
      start_time: startTime
        ? `${startTime}:00`
        : null,
      end_time: endTime
        ? `${endTime}:00`
        : null,
      place: place.trim() || null,
      place_id: null,
      memo: memo.trim() || null,
      order_index: nextOrderIndex,
    };

    submitting.current = true;
    setLoading(true);

    try {
      await createSchedule(tripDayId, data);

      onCreated();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(
            getScheduleErrorMessage(err.message),
        );
      } else {
        setError(
          "일정 생성 결과를 확인하지 못했습니다. 다시 제출하기 전에 최신 일정을 확인해 주세요.",
        );
      }
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  return (
    <section className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-5">
      <h4 className="mb-5 font-bold text-slate-900">
        새 일정 추가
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
            placeholder="예: 도톤보리 관광"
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
            placeholder="예: 도톤보리"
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
            placeholder="일정에 대한 메모를 입력하세요."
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
            disabled={loading}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "추가 중..."
              : "일정 추가"}
          </button>
        </div>
      </form>
    </section>
  );
}