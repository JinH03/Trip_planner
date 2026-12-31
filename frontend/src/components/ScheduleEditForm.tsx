"use client";

import { useId, useRef, useState } from "react";
import type { FormEvent } from "react";

import PlaceSearch from "@/components/PlaceSearch";
import SelectedPlaceCard from "@/components/SelectedPlaceCard";
import FavoritePlacePicker from "@/components/FavoritePlacePicker";
import LivePlaceInfo from "@/components/LivePlaceInfo";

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

type PlaceMode = "manual" | "search" | "favorite";

function timeToSeconds(value: string): number {
  const [
    hours = 0,
    minutes = 0,
    seconds = 0,
  ] = value.split(":").map(Number);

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
    schedule.place_info || schedule.place_id !== null
      ? "search"
      : "manual";

  // 연결된 장소의 기존 이름을 직접 입력값으로 복사하지 않는다.
  const initialManualPlace =
    initialPlaceMode === "manual"
      ? schedule.place ?? ""
      : "";

  const [title, setTitle] =
    useState(schedule.title);

  const [startTime, setStartTime] =
    useState(initialStartTime);

  const [endTime, setEndTime] =
    useState(initialEndTime);

  const [place, setPlace] =
    useState(initialManualPlace);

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

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitStatus, setSubmitStatus] = useState("");

  const submitting = useRef(false);

  // 장소 변경 여부 확인

  const hasPlaceChanges =
    placeMode === "manual"
      ? place.trim() !== initialManualPlace.trim() ||
        schedule.place_id !== null
      : savedPlace !== null
        ? savedPlace.id !== schedule.place_id ||
          schedule.place !== null
        : selectedPlace !== schedule.place_info ||
          placeMode !== initialPlaceMode;

  const hasChanges =
    title.trim() !== schedule.title ||
    startTime !== initialStartTime ||
    endTime !== initialEndTime ||
    memo.trim() !== (schedule.memo ?? "") ||
    hasPlaceChanges;

  function handlePlaceModeChange(mode: PlaceMode) {
    if (submitting.current || mode === placeMode) {
      return;
    }

    setPlaceMode(mode);
    setSelectedPlace(null);
    setSavedPlace(null);
    setError("");
  }

  function handleSelectPlace(result: PlaceSearchResult) {
    if (submitting.current) {
      return;
    }

    setSelectedPlace(result);
    setSavedPlace(null);
    setError("");
  }

  function handleSelectFavorite(favoritePlace: PlaceResponse) {
    if (submitting.current) {
      return;
    }

    if (favoritePlace.source === "unknown") {
      setError("출처를 확인할 수 없는 장소입니다.");
      return;
    }

    setSelectedPlace(favoritePlace);
    setSavedPlace(favoritePlace);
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

    if (submitting.current || !hasChanges) {
      return;
    }

    setError("");

    const trimmedTitle = title.trim();
    const trimmedPlace = place.trim();
    const trimmedMemo = memo.trim();

    // 1. 일정 제목 검증

    if (!trimmedTitle) {
      setError("일정 제목을 입력해 주세요.");
      return;
    }

    if (trimmedTitle.length > 200) {
      setError("일정 제목은 200자 이하로 입력해 주세요.");
      return;
    }

    // 2. 시간 정규화
    // 변경하지 않은 시간은 기존 초 단위까지 유지한다.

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

    // 3. 시작 및 종료 시간 검증

    if (
      nextStartTime &&
      nextEndTime &&
      timeToSeconds(nextEndTime) <=
        timeToSeconds(nextStartTime)
    ) {
      setError("종료 시간은 시작 시간보다 늦어야 합니다.");
      return;
    }

    // 4. 직접 입력 장소 검증

    if (
      placeMode === "manual" &&
      trimmedPlace.length > 200
    ) {
      setError("장소 이름은 200자 이하로 입력해 주세요.");
      return;
    }

    // 5. 검색 및 즐겨찾기 장소 검증

    if (placeMode !== "manual") {
      if (!selectedPlace) {
        setError("장소를 선택해 주세요.");
        return;
      }

      if (
        placeMode === "favorite" &&
        !savedPlace
      ) {
        setError("즐겨찾기 장소를 다시 선택해 주세요.");
        return;
      }

      if (savedPlace?.source === "unknown") {
        setError(
          "출처를 확인할 수 없는 장소입니다. 장소를 다시 선택해 주세요.",
        );
        return;
      }

      if (
        !savedPlace &&
        !selectedPlace.external_place_id
      ) {
        setError("유효한 Google Place ID가 없습니다.");
        return;
      }

      if (
        !savedPlace &&
        (
          !selectedPlace.name.trim() ||
          selectedPlace.name.trim().length > 200
        )
      ) {
        setError("유효한 장소 이름을 선택해 주세요.");
        return;
      }
    }

    // 6. 메모 검증

    if (trimmedMemo.length > 500) {
      setError("메모는 500자 이하로 입력해 주세요.");
      return;
    }

    // 7. 일정 시간 충돌 검사

    const conflictingSchedule =
      findScheduleConflict(
        schedules,
        nextStartTime,
        nextEndTime,
        schedule.id,
      );

    if (conflictingSchedule) {
      setError(
        `"${conflictingSchedule.title}" 일정과 시간이 겹칩니다.`,
      );
      return;
    }

    // 8. 중복 제출 방지

    submitting.current = true;
    setLoading(true);

    let stage: "place" | "schedule" = "schedule";

    try {
      let placeName: string | null = null;
      let placeId: number | null = null;

      // 9. 장소 참조 저장 및 기존 ID 재사용

      if (placeMode !== "manual" && selectedPlace) {
        stage = "place";

        setSubmitStatus(
          savedPlace
            ? "기존 장소를 연결하고 있습니다."
            : "장소 참조를 저장하고 있습니다.",
        );

        const storedPlace =
          savedPlace ??
          (await createPlace(selectedPlace));

        setSavedPlace(storedPlace);

        // 연결된 장소 이름은 일정에 중복 저장하지 않는다.
        placeName = null;
        placeId = storedPlace.id;
      } else {
        // 직접 입력 모드에서는 기존 장소 연결을 해제한다.
        placeName = trimmedPlace || null;
        placeId = null;
      }

      // 10. 일정 수정 요청 데이터

      stage = "schedule";

      setSubmitStatus("일정을 수정하고 있습니다.");

      const data: ScheduleUpdateRequest = {
        title: trimmedTitle,
        start_time: nextStartTime,
        end_time: nextEndTime,
        place: placeName,
        place_id: placeId,
        memo: trimmedMemo || null,
        order_index: schedule.order_index,
      };

      // 11. 일정 수정 API 호출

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
            ? `장소 처리 실패: ${message}`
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
    <form
      onSubmit={handleSubmit}
      aria-busy={loading}
      className="space-y-5 rounded-xl border border-blue-200 bg-blue-50/30 p-5"
    >
      {/* Header */}

      <div>
        <h4 className="text-lg font-bold text-slate-900">
          일정 수정
        </h4>

        <p className="mt-1 text-sm text-slate-500">
          일정 정보와 연결된 장소를 수정하세요.
        </p>
      </div>

      {/* 일정 제목 */}

      <div>
        <label
          htmlFor={`${formId}-title`}
          className="mb-2 block text-sm font-semibold text-slate-700"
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
          required
          maxLength={200}
          disabled={loading}
          placeholder="일정 제목을 입력하세요."
          className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
        />
      </div>

      {/* 시작 및 종료 시간 */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${formId}-start-time`}
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            시작 시간
          </label>

          <input
            id={`${formId}-start-time`}
            type="time"
            value={startTime}
            onChange={(event) =>
              setStartTime(event.target.value)
            }
            disabled={loading}
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:bg-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor={`${formId}-end-time`}
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            종료 시간
          </label>

          <input
            id={`${formId}-end-time`}
            type="time"
            value={endTime}
            onChange={(event) =>
              setEndTime(event.target.value)
            }
            disabled={loading}
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:bg-slate-100"
          />
        </div>
      </div>

      {/* 장소 입력 방식 */}

      <div>
        <p className="mb-2 text-sm font-semibold text-slate-700">
          장소 입력 방식
        </p>

        <div className="mb-3 grid grid-cols-3 gap-2">
          {(
            [
              {
                value: "manual",
                label: "직접 입력",
              },
              {
                value: "search",
                label: "장소 검색",
              },
              {
                value: "favorite",
                label: "즐겨찾기",
              },
            ] as const
          ).map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={placeMode === value}
              onClick={() =>
                handlePlaceModeChange(value)
              }
              disabled={loading}
              className={`rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 ${
                placeMode === value
                  ? "border-blue-600 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* 기존 장소 연결 해제 안내 */}

        {placeMode === "manual" &&
          schedule.place_id !== null && (
            <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700">
              직접 입력 방식으로 저장하면 기존
              장소 데이터와의 연결이 해제됩니다.
              장소 자체나 즐겨찾기가 삭제되는
              것은 아닙니다.
            </p>
          )}

        {/* 장소 정보 누락 안내 */}

        {placeMode !== "manual" &&
          schedule.place_id !== null &&
          !schedule.place_info &&
          !selectedPlace && (
            <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700">
              기존 장소의 상세 정보를 확인할 수
              없습니다. 장소를 다시 선택하거나
              직접 입력 방식으로 변경해 주세요.
            </p>
          )}

        {/* 직접 입력 */}

        {placeMode === "manual" ? (
          <input
            type="text"
            aria-label="장소 이름"
            value={place}
            onChange={(event) =>
              setPlace(event.target.value)
            }
            maxLength={200}
            disabled={loading}
            placeholder="장소 이름을 입력하세요."
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:bg-slate-100"
          />

        /* 기존 저장 장소 */

        ) : savedPlace ? (
          <div className="rounded-xl border border-blue-200 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="mb-2 text-xs font-semibold text-blue-600">
                  선택된 장소
                </p>

                <LivePlaceInfo place={savedPlace} />
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleRemovePlace}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-50"
              >
                선택 해제
              </button>
            </div>
          </div>

        /* 선택된 검색 결과 */

        ) : selectedPlace ? (
          <SelectedPlaceCard
            place={selectedPlace}
            disabled={loading}
            onRemove={handleRemovePlace}
          />

        /* Google Places 검색 */

        ) : placeMode === "search" ? (
          <PlaceSearch
            tripId={tripId}
            disabled={loading}
            onSelect={handleSelectPlace}
          />

        /* 즐겨찾기 장소 선택 */

        ) : (
          <FavoritePlacePicker
            disabled={loading}
            onSelect={handleSelectFavorite}
          />
        )}

        {placeMode !== "manual" && (
          <p className="mt-2 text-xs text-slate-500">
            장소 참조를 연결하며,
            Google 장소 정보는 실시간으로 조회합니다.
          </p>
        )}
      </div>

      {/* 메모 */}

      <div>
        <label
          htmlFor={`${formId}-memo`}
          className="mb-2 block text-sm font-semibold text-slate-700"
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
          rows={4}
          disabled={loading}
          placeholder="일정에 대한 메모를 입력하세요."
          className="w-full resize-y rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:bg-slate-100"
        />

        <p className="mt-1 text-right text-xs text-slate-400">
          {memo.length} / 500
        </p>
      </div>

      {/* 저장 상태 */}

      {submitStatus && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700"
        >
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"
          />

          {submitStatus}
        </div>
      )}

      {/* 오류 메시지 */}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
        >
          {error}
        </div>
      )}

      {/* 변경 사항 안내 */}

      {!hasChanges && !loading && (
        <p className="text-xs text-slate-500">
          변경된 내용이 없습니다.
        </p>
      )}

      {/* Action Buttons */}

      <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          취소
        </button>

        <button
          type="submit"
          disabled={loading || !hasChanges}
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "수정 중..." : "수정 완료"}
        </button>
      </div>
    </form>
  );
}