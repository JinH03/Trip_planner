"use client";

import {
  useId,
  useRef,
  useState,
} from "react";

import type { FormEvent } from "react";

import PlaceSearch from "@/components/PlaceSearch";
import SelectedPlaceCard from "@/components/SelectedPlaceCard";

import { updateSchedule } from "@/lib/schedule";
import { createPlace } from "@/lib/place";
import { ApiError } from "@/lib/api";

import {
  findScheduleConflict,
  getScheduleErrorMessage,
} from "@/utils/schedule";

import type {
  ScheduleResponse,
  ScheduleUpdateRequest,
} from "@/types/schedule";

import type {
  PlaceSearchResult,
  PlaceResponse,
} from "@/types/place";

interface ScheduleEditFormProps {
  tripId: number;
  schedule: ScheduleResponse;
  schedules: ScheduleResponse[];
  onUpdated: () => void;
  onCancel: () => void;
}

type PlaceMode = "manual" | "search";

function timeToSeconds(value: string): number {
  const [hours, minutes, seconds = 0] =
    value.split(":").map(Number);

  return hours * 3600 + minutes * 60 + seconds;
}

export default function ScheduleEditForm({
  tripId,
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

  const initialPlaceMode: PlaceMode =
    schedule.place_info ? "search" : "manual";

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

  const [placeMode, setPlaceMode] =
    useState<PlaceMode>(initialPlaceMode);

  const [selectedPlace, setSelectedPlace] =
    useState<PlaceSearchResult | null>(
      schedule.place_info,
    );

  const [savedPlace, setSavedPlace] =
    useState<PlaceResponse | null>(
      schedule.place_info,
    );

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [submitStatus, setSubmitStatus] =
    useState("");

  const submitting = useRef(false);

  const hasPlaceChanges =
    placeMode !== initialPlaceMode ||
    (
      placeMode === "manual"
        ? place.trim() !==
          (schedule.place ?? "") ||
          schedule.place_id !== null
        : selectedPlace !== schedule.place_info
    );

  const hasChanges =
    title.trim() !== schedule.title ||
    startTime !== initialStartTime ||
    endTime !== initialEndTime ||
    memo.trim() !== (schedule.memo ?? "") ||
    hasPlaceChanges;

  function handlePlaceModeChange(
    mode: PlaceMode,
  ) {
    if (submitting.current) {
      return;
    }

    setPlaceMode(mode);
    setError("");
  }

  function handleSelectPlace(
    result: PlaceSearchResult,
  ) {
    if (submitting.current) {
      return;
    }

    setSelectedPlace(result);
    setSavedPlace(null);
    setError("");
  }

  function handleRemovePlace() {
    if (submitting.current) {
      return;
    }

    setSelectedPlace(null);
    setSavedPlace(null);
    setError("");
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      submitting.current ||
      !hasChanges
    ) {
      return;
    }

    setError("");

    const normalizedTitle = title.trim();

    if (!normalizedTitle) {
      setError("일정 제목을 입력해 주세요.");
      return;
    }

    if (normalizedTitle.length > 200) {
      setError("제목은 200자 이하여야 합니다.");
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
      timeToSeconds(nextEndTime) <=
        timeToSeconds(nextStartTime)
    ) {
      setError(
        "종료 시간은 시작 시간보다 늦어야 합니다.",
      );
      return;
    }

    if (
      placeMode === "manual" &&
      place.trim().length > 200
    ) {
      setError("장소는 200자 이하여야 합니다.");
      return;
    }

    if (memo.trim().length > 500) {
      setError("메모는 500자 이하여야 합니다.");
      return;
    }

    if (
      placeMode === "search" &&
      !selectedPlace
    ) {
      setError(
        "검색 결과에서 장소를 선택해 주세요.",
      );
      return;
    }

    if (
      placeMode === "search" &&
      selectedPlace &&
      (
        !selectedPlace.name.trim() ||
        selectedPlace.name.trim().length > 200
      )
    ) {
      setError(
        "선택한 장소 이름이 유효하지 않습니다.",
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

    submitting.current = true;
    setLoading(true);

    let placeName: string | null = null;
    let placeId: number | null = null;

    let stage: "place" | "schedule" =
      "schedule";

    try {
      if (
        placeMode === "search" &&
        selectedPlace
      ) {
        stage = "place";

        setSubmitStatus(
          "장소 정보를 확인하고 있습니다...",
        );

        const storedPlace =
          savedPlace ??
          (await createPlace(selectedPlace));

        setSavedPlace(storedPlace);

        placeName = storedPlace.name;
        placeId = storedPlace.id;
      } else {
        placeName = place.trim() || null;
        placeId = null;
      }

      stage = "schedule";

      setSubmitStatus(
        "일정을 수정하고 있습니다...",
      );

      const data: ScheduleUpdateRequest = {
        title: normalizedTitle,
        start_time: nextStartTime,
        end_time: nextEndTime,
        place: placeName,
        place_id: placeId,
        memo: memo.trim() || null,
        order_index: schedule.order_index,
      };

      await updateSchedule(
        schedule.trip_day_id,
        schedule.id,
        data,
      );

      onUpdated();
    } catch (err) {
      if (err instanceof ApiError) {
        const message =
          getScheduleErrorMessage(err.message);

        setError(
          stage === "place"
            ? `장소 저장 실패: ${message}`
            : message,
        );
      } else {
        setError(
          stage === "place"
            ? "장소 저장 결과를 확인하지 못했습니다. 다시 시도하기 전에 저장 상태를 확인해 주세요."
            : "일정 수정 결과를 확인하지 못했습니다. 최신 일정을 확인해 주세요.",
        );
      }
    } finally {
      submitting.current = false;
      setLoading(false);
      setSubmitStatus("");
    }
  }

  return (
    <section className="rounded-xl border border-blue-200 bg-blue-50 p-5">
      <h4 className="mb-5 font-bold text-slate-900">
        일정 수정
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

        <div className="space-y-3">
          <p className="text-sm font-medium text-slate-700">
            장소 입력 방식
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={placeMode === "manual"}
              disabled={loading}
              onClick={() =>
                handlePlaceModeChange("manual")
              }
              className={`rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50 ${
                placeMode === "manual"
                  ? "bg-blue-600 text-white"
                  : "border border-slate-300 bg-white text-slate-600"
              }`}
            >
              직접 입력
            </button>

            <button
              type="button"
              aria-pressed={placeMode === "search"}
              disabled={loading}
              onClick={() =>
                handlePlaceModeChange("search")
              }
              className={`rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50 ${
                placeMode === "search"
                  ? "bg-blue-600 text-white"
                  : "border border-slate-300 bg-white text-slate-600"
              }`}
            >
              장소 검색
            </button>
          </div>

          {placeMode === "manual" ? (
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
                placeholder="장소 이름 직접 입력"
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500"
              />

              <p className="mt-2 text-xs text-slate-500">
                직접 입력 방식으로 저장하면
                기존 장소 연결이 해제됩니다.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {selectedPlace ? (
                <SelectedPlaceCard
                  place={selectedPlace}
                  disabled={loading}
                  onRemove={handleRemovePlace}
                />
              ) : (
                <PlaceSearch
                  tripId={tripId}
                  disabled={loading}
                  onSelect={handleSelectPlace}
                />
              )}

              <p className="text-xs text-slate-500">
                다른 장소로 변경하려면
                기존 장소를 선택 해제해 주세요.
              </p>
            </div>
          )}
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

        {!hasChanges && (
          <p className="text-sm text-slate-500">
            변경된 내용이 없습니다.
          </p>
        )}

        {submitStatus && (
          <p
            role="status"
            className="rounded-lg bg-blue-100 p-3 text-sm text-blue-700"
          >
            {submitStatus}
          </p>
        )}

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
            disabled={loading || !hasChanges}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "저장 중..." : "수정 저장"}
          </button>
        </div>
      </form>
    </section>
  );
}