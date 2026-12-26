
"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { deleteTrip } from "@/lib/trip";
import { ApiError } from "@/lib/api";

interface TripDeleteButtonProps {
  tripId: number;
  tripTitle: string;
  onDeletingChange: (deleting: boolean) => void;
}

export default function TripDeleteButton({
  tripId,
  tripTitle,
  onDeletingChange,
}: TripDeleteButtonProps) {
  const router = useRouter();

  const [showConfirm, setShowConfirm] =
    useState(false);

  const [deleting, setDeleting] =
    useState(false);

  const [error, setError] = useState("");

  const submitting = useRef(false);

  function handleOpen() {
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
    if (submitting.current) {
      return;
    }

    submitting.current = true;

    setDeleting(true);
    setError("");
    onDeletingChange(true);

    try {
      await deleteTrip(tripId);

      router.replace("/trips");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 404) {
          setError(
            "여행이 이미 삭제되었거나 접근 권한이 없습니다.",
          );
        } else {
          setError(err.message);
        }
      } else {
        setError(
          "삭제 결과를 확인하지 못했습니다. 여행 목록을 확인해 주세요.",
        );
      }

      submitting.current = false;
      setDeleting(false);
      onDeletingChange(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleOpen}
        disabled={deleting}
        className="rounded-lg border border-red-200 px-5 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        🗑️ 여행 삭제
      </button>

      {showConfirm && (
        <div
          role="group"
          aria-labelledby="delete-confirm-title"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 p-5"
        >
          <h3
            id="delete-confirm-title"
            className="font-bold text-red-800"
          >
            여행을 삭제하시겠습니까?
          </h3>

          <p className="mt-3 break-words text-sm text-red-700">
            &quot;{tripTitle}&quot; 여행과 관련
            날짜 및 일정이 삭제될 수 있습니다.
          </p>

          <p className="mt-2 text-sm font-semibold text-red-700">
            삭제한 여행은 복구할 수 없습니다.
          </p>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-lg bg-white p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleCancel}
              disabled={deleting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              취소
            </button>

            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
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
