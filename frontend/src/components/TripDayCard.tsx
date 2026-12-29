"use client";

import { useRef, useState } from "react";

import ScheduleCreateForm from "@/components/ScheduleCreateForm";
import ScheduleEditForm from "@/components/ScheduleEditForm";
import ScheduleDeleteButton from "@/components/ScheduleDeleteButton";
import SchedulePlaceInfo from "@/components/SchedulePlaceInfo";

import { reorderSchedules } from "@/lib/schedule";
import { ApiError } from "@/lib/api";

import {
  sortSchedulesByManual,
  sortSchedulesByTime,
  getScheduleErrorMessage,
} from "@/utils/schedule";

import type {
  ScheduleSortBy,
  ScheduleReorderRequest,
} from "@/types/schedule";

import type {
  TripDayWithSchedules,
} from "@/types/trip";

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
  return time ? time.slice(0, 5) : "미정";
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

    const targetIndex = index + direction;

    if (
      targetIndex < 0 ||
      targetIndex >= sortedSchedules.length
    ) {
      return;
    }

    const reordered = [...sortedSchedules];

    [
      reordered[index],
      reordered[targetIndex],
    ] = [
      reordered[targetIndex],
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
          "일정 순서 변경 결과를 확인하지 못했습니다. 최신 일정을 확인해 주세요.",
        );
      }
    } finally {
      reorderLock.current = false;

      setReordering(false);
      onBusyChange(false);
    }
  }

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700">
            DAY {day.day_number}
          </span>

          <h3 className="mt-2 text-lg font-bold text-slate-900">
            {formatDate(day.date)}
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            일정 {day.schedules.length}개
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          disabled={isBusy}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          + 일정 추가
        </button>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={sortBy === "manual"}
          onClick={() => setSortBy("manual")}
          disabled={isBusy}
          className={`rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-50 ${
            sortBy === "manual"
              ? "bg-slate-900 text-white"
              : "border border-slate-200 text-slate-600"
          }`}
        >
          수동 순서
        </button>

        <button
          type="button"
          aria-pressed={sortBy === "time"}
          onClick={() => setSortBy("time")}
          disabled={isBusy}
          className={`rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-50 ${
            sortBy === "time"
              ? "bg-slate-900 text-white"
              : "border border-slate-200 text-slate-600"
          }`}
        >
          시간순
        </button>
      </div>

      {sortBy === "time" && (
        <p className="mt-2 text-xs text-slate-500">
          시간순 정렬은 화면 표시 순서만 변경합니다.
        </p>
      )}

      {reordering && (
        <p
          role="status"
          className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-700"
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

      <div className="mt-5 space-y-4">
        {sortedSchedules.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
            <p className="text-sm text-slate-500">
              등록된 일정이 없습니다.
            </p>
          </div>
        ) : (
          sortedSchedules.map(
            (schedule, index) => (
              <div key={schedule.id}>
                {editingScheduleId ===
                  schedule.id &&
                !disabled ? (
                  <ScheduleEditForm
                    tripId={day.trip_id}
                    schedule={schedule}
                    schedules={day.schedules}
                    onUpdated={handleUpdated}
                    onCancel={handleCancelEdit}
                  />
                ) : (
                  <div className="space-y-4 rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h4 className="break-words font-semibold text-slate-900">
                          {index + 1}. {schedule.title}
                        </h4>

                        <p className="mt-2 text-sm font-medium text-blue-600">
                          {formatTime(
                            schedule.start_time,
                          )}
                          {" ~ "}
                          {formatTime(
                            schedule.end_time,
                          )}
                        </p>
                      </div>

                      <div className="flex gap-1">
                        <button
                          type="button"
                          aria-label="일정 위로 이동"
                          disabled={
                            isBusy ||
                            sortBy !== "manual" ||
                            index === 0
                          }
                          onClick={() =>
                            void handleMove(index, -1)
                          }
                          className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                        >
                          ↑
                        </button>

                        <button
                          type="button"
                          aria-label="일정 아래로 이동"
                          disabled={
                            isBusy ||
                            sortBy !== "manual" ||
                            index ===
                              sortedSchedules.length - 1
                          }
                          onClick={() =>
                            void handleMove(index, 1)
                          }
                          className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                        >
                          ↓
                        </button>
                      </div>
                    </div>

                    <SchedulePlaceInfo
                      schedule={schedule}
                      disabled={isBusy}
                    />

                    {schedule.memo && (
                      <div className="rounded-lg bg-slate-50 p-3">
                        <p className="mb-1 text-xs font-medium text-slate-500">
                          메모
                        </p>

                        <p className="whitespace-pre-wrap break-words text-sm text-slate-700">
                          {schedule.memo}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap items-start justify-end gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleEdit(schedule.id)
                        }
                        disabled={isBusy}
                        className="rounded-lg border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-50 disabled:opacity-50"
                      >
                        수정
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
                            deletingScheduleId !==
                              schedule.id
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
          )
        )}
      </div>

      {showCreateForm && !disabled && (
        <ScheduleCreateForm
          tripId={day.trip_id}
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