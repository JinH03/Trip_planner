"use client";

import { useId, useRef, useState } from "react";

import { deleteSchedule } from "@/lib/schedule";
import { ApiError } from "@/lib/api";

interface ScheduleDeleteButtonProps {
  tripDayId: number;
  scheduleId: number;
  scheduleTitle: string;
  disabled?: boolean;
  onDeleted: () => void;
  onDeletingChange: (deleting: boolean) => void;
}

export default function ScheduleDeleteButton({
  tripDayId,
  scheduleId,
  scheduleTitle,
  disabled = false,
  onDeleted,
  onDeletingChange,
}: ScheduleDeleteButtonProps) {
  const confirmId = useId();

  const [showConfirm, setShowConfirm] =
    useState(false);

  const [deleting, setDeleting] =
    useState(false);

  const [error, setError] =
    useState("");

  const submitting = useRef(false);

  function handleOpen() {
    if (disabled || submitting.current) {
      return;
    }

    setError("");
    setShowConfirm(true);
  }

  function handleCancel() {
    if (submitting.current) {
      return;
    }

    setShowConfirm(false);
    setError("");
  }

  async function handleDelete() {
    if (disabled || submitting.current) {
      return;
    }

    submitting.current = true;

    setDeleting(true);
    setError("");

    onDeletingChange(true);

    try {
      await deleteSchedule(
        tripDayId,
        scheduleId,
      );
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 404) {
          setError(
            "일정이 이미 삭제되었거나 접근 권한이 없습니다.",
          );
        } else {
          setError(err.message);
        }
      } else {
        setError(
          "삭제 결과를 확인하지 못했습니다. 최신 일정을 확인해 주세요.",
        );
      }

      submitting.current = false;
      setDeleting(false);
      onDeletingChange(false);

      return;
    }

    setShowConfirm(false);
    onDeletingChange(false);
    onDeleted();
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleOpen}
        disabled={disabled || deleting}
        className="rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        🗑️ 삭제
      </button>

      {showConfirm && (
        <div
          role="group"
          aria-labelledby={confirmId}
          className="mt-3 rounded-xl border border-red-200 bg-red-50 p-4"
        >
          <h4
            id={confirmId}
            className="font-bold text-red-800"
          >
            일정을 삭제하시겠습니까?
          </h4>

          <p className="mt-2 break-words text-sm text-red-700">
            &quot;{scheduleTitle}&quot; 일정이
            삭제됩니다.
          </p>

          <p className="mt-2 text-sm font-semibold text-red-700">
            삭제한 일정은 복구할 수 없습니다.
          </p>

          {error && (
            <p
              role="alert"
              className="mt-3 rounded-lg bg-white p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCancel}
              disabled={deleting}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              취소
            </button>

            <button
              type="button"
              onClick={handleDelete}
              disabled={disabled || deleting}
              className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {deleting
                ? "삭제 중..."
                : "삭제하기"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}