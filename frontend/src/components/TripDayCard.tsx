"use client";

import { useRef, useState } from "react";

import ScheduleCreateForm from "@/components/ScheduleCreateForm";
import ScheduleEditForm from "@/components/ScheduleEditForm";
import ScheduleDeleteButton from "@/components/ScheduleDeleteButton";

import { reorderSchedules } from "@/lib/schedule";
import { ApiError } from "@/lib/api";

import {
  sortSchedulesByManual,
  sortSchedulesByTime,
  getScheduleErrorMessage,
} from "@/utils/schedule";

import type {
  TripDayWithSchedules,
} from "@/types/trip";

import type {
  ScheduleSortBy,
  ScheduleReorderRequest,
} from "@/types/schedule";

interface TripDayCardProps {
  day: TripDayWithSchedules;
  onScheduleChanged: () => void;
  onBusyChange: (busy: boolean) => void;
  disabled?: boolean;
}

function formatDate(date: string): string {
  return date.replaceAll("-", ".");
}

function formatTime(
  time: string | null,
): string {
  return time
    ? time.slice(0, 5)
    : "미정";
}

export default function TripDayCard({
  day,
  onScheduleChanged,
  onBusyChange,
  disabled = false,
}: TripDayCardProps) {
  const [showCreateForm, setShowCreateForm] =
    useState(false);

  const [editingScheduleId, setEditingScheduleId] =
    useState<number | null>(null);

  const [deletingScheduleId, setDeletingScheduleId] =
    useState<number | null>(null);

  const [sortBy, setSortBy] =
    useState<ScheduleSortBy>("manual");

  const [reordering, setReordering] =
    useState(false);

  const [reorderError, setReorderError] =
    useState("");

  const reorderLock = useRef(false);

  const nextOrderIndex =
    day.schedules.reduce(
      (max, schedule) =>
        Math.max(max, schedule.order_index),
      -1,
    ) + 1;

  const sortedSchedules =
    sortBy === "manual"
      ? sortSchedulesByManual(day.schedules)
      : sortSchedulesByTime(day.schedules);

  const isFormOpen =
    showCreateForm ||
    editingScheduleId !== null;

  const isBusy =
    disabled ||
    isFormOpen ||
    deletingScheduleId !== null ||
    reordering;

  function handleOpenCreate() {
    if (isBusy) {
      return;
    }

    setReorderError("");

    onBusyChange(true);
    setShowCreateForm(true);
  }

  function handleCancelCreate() {
    setShowCreateForm(false);

    onBusyChange(false);
  }

  function handleCreated() {
    setShowCreateForm(false);

    onScheduleChanged();
    onBusyChange(false);
  }

  function handleEdit(scheduleId: number) {
    if (isBusy) {
      return;
    }

    setReorderError("");

    onBusyChange(true);
    setEditingScheduleId(scheduleId);
  }

  function handleCancelEdit() {
    setEditingScheduleId(null);

    onBusyChange(false);
  }

  function handleUpdated() {
    setEditingScheduleId(null);

    onScheduleChanged();
    onBusyChange(false);
  }

  function handleDeleted() {
    setDeletingScheduleId(null);

    onScheduleChanged();
    onBusyChange(false);
  }

  function handleDeletingChange(
    scheduleId: number,
    deleting: boolean,
  ) {
    setDeletingScheduleId(
      deleting ? scheduleId : null,
    );

    if (deleting) {
      setReorderError("");
    }

    onBusyChange(deleting);
  }

  async function handleMove(
    index: number,
    direction: -1 | 1,
  ) {
    if (
      isBusy ||
      reorderLock.current ||
      sortBy !== "manual"
    ) {
      return;
    }

    const newIndex = index + direction;

    if (
      newIndex < 0 ||
      newIndex >= sortedSchedules.length
    ) {
      return;
    }

    const reordered = [...sortedSchedules];

    [
      reordered[index],
      reordered[newIndex],
    ] = [
      reordered[newIndex],
      reordered[index],
    ];

    const data: ScheduleReorderRequest = {
      schedules: reordered.map(
        (schedule, orderIndex) => ({
          schedule_id: schedule.id,
          order_index: orderIndex,
        }),
      ),
    };

    reorderLock.current = true;

    setReordering(true);
    setReorderError("");

    onBusyChange(true);

    try {
      await reorderSchedules(day.id, data);

      onScheduleChanged();
    } catch (err) {
      if (err instanceof ApiError) {
        setReorderError(
          getScheduleErrorMessage(err.message),
        );
      } else {
        setReorderError(
          "순서 변경 결과를 확인하지 못했습니다. 최신 일정을 확인해 주세요.",
        );
      }
    } finally {
      reorderLock.current = false;

      setReordering(false);

      onBusyChange(false);
    }
  }

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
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

        {!showCreateForm && (
          <button
            type="button"
            disabled={isBusy}
            onClick={handleOpenCreate}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            + 일정 추가
          </button>
        )}
      </div>

      {day.schedules.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isBusy}
            aria-pressed={sortBy === "manual"}
            onClick={() => setSortBy("manual")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${
              sortBy === "manual"
                ? "bg-blue-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            수동 정렬
          </button>

          <button
            type="button"
            disabled={isBusy}
            aria-pressed={sortBy === "time"}
            onClick={() => setSortBy("time")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${
              sortBy === "time"
                ? "bg-blue-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            시간순 정렬
          </button>
        </div>
      )}

      {sortBy === "time" && (
        <p className="mt-3 text-xs text-slate-500">
          시작 시간 기준으로 표시합니다.
          순서 변경은 수동 정렬에서 가능합니다.
        </p>
      )}

      {reordering && (
        <p
          role="status"
          className="mt-4 text-sm font-medium text-blue-600"
        >
          일정 순서를 변경하고 있습니다...
        </p>
      )}

      {reorderError && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
        >
          {reorderError}
        </p>
      )}

      <div className="mt-5 border-t border-slate-100 pt-5">
        {sortedSchedules.length === 0 ? (
          <p className="py-3 text-sm text-slate-400">
            등록된 일정이 없습니다.
          </p>
        ) : (
          <div className="space-y-3">
            {sortedSchedules.map(
              (schedule, index) => (
                <div key={schedule.id}>
                  {editingScheduleId === schedule.id &&
                  !disabled ? (
                    <ScheduleEditForm
                      schedule={schedule}
                      schedules={day.schedules}
                      onUpdated={handleUpdated}
                      onCancel={handleCancelEdit}
                    />
                  ) : (
                    <div className="rounded-lg bg-slate-50 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-sm font-bold text-blue-700">
                            {index + 1}
                          </span>

                          <p className="break-words font-semibold text-slate-900">
                            {schedule.title}
                          </p>
                        </div>

                        <div className="flex shrink-0 gap-2">
                          <button
                            type="button"
                            aria-label={`${schedule.title} 위로 이동`}
                            disabled={
                              isBusy ||
                              sortBy !== "manual" ||
                              index === 0
                            }
                            onClick={() =>
                              void handleMove(index, -1)
                            }
                            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            ↑
                          </button>

                          <button
                            type="button"
                            aria-label={`${schedule.title} 아래로 이동`}
                            disabled={
                              isBusy ||
                              sortBy !== "manual" ||
                              index ===
                                sortedSchedules.length - 1
                            }
                            onClick={() =>
                              void handleMove(index, 1)
                            }
                            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            ↓
                          </button>
                        </div>
                      </div>

                      <p className="mt-3 text-sm text-slate-500">
                        🕒 {formatTime(schedule.start_time)}
                        {" ~ "}
                        {formatTime(schedule.end_time)}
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

                      <div className="mt-4 flex flex-col items-end gap-3 border-t border-slate-200 pt-3">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleEdit(schedule.id)
                          }
                          className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm font-semibold text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          ✏️ 수정
                        </button>

                        <ScheduleDeleteButton
                          tripDayId={day.id}
                          scheduleId={schedule.id}
                          scheduleTitle={schedule.title}
                          disabled={
                            disabled ||
                            isFormOpen ||
                            reordering ||
                            (
                              deletingScheduleId !== null &&
                              deletingScheduleId !== schedule.id
                            )
                          }
                          onDeleted={handleDeleted}
                          onDeletingChange={(deleting) =>
                            handleDeletingChange(
                              schedule.id,
                              deleting,
                            )
                          }
                        />
                      </div>
                    </div>
                  )}
                </div>
              ),
            )}
          </div>
        )}
      </div>

      {showCreateForm && !disabled && (
        <ScheduleCreateForm
          tripDayId={day.id}
          nextOrderIndex={nextOrderIndex}
          schedules={day.schedules}
          onCreated={handleCreated}
          onCancel={handleCancelCreate}
        />
      )}
    </article>
  );
}