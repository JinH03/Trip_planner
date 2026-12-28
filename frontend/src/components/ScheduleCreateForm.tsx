"use client";

import {
  useId,
  useRef,
  useState,
} from "react";

import type { FormEvent } from "react";

import PlaceSearch from "@/components/PlaceSearch";
import SelectedPlaceCard from "@/components/SelectedPlaceCard";

import { createSchedule } from "@/lib/schedule";
import { createPlace } from "@/lib/place";
import { ApiError } from "@/lib/api";

import {
  findScheduleConflict,
  getScheduleErrorMessage,
} from "@/utils/schedule";

import type {
  ScheduleResponse,
  ScheduleCreateRequest,
} from "@/types/schedule";

import type {
  PlaceSearchResult,
  PlaceResponse,
} from "@/types/place";

interface ScheduleCreateFormProps {
  tripId: number;
  tripDayId: number;
  nextOrderIndex: number;
  schedules: ScheduleResponse[];
  onCreated: () => void;
  onCancel: () => void;
}

type PlaceMode = "manual" | "search";

export default function ScheduleCreateForm({
  tripId,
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

  const [placeMode, setPlaceMode] =
    useState<PlaceMode>("manual");

  const [selectedPlace, setSelectedPlace] =
    useState<PlaceSearchResult | null>(null);

  const [savedPlace, setSavedPlace] =
    useState<PlaceResponse | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [submitStatus, setSubmitStatus] =
    useState("");

  const submitting = useRef(false);

  function handlePlaceModeChange(
    mode: PlaceMode,
  ) {
    if (loading || submitting.current) {
      return;
    }

    setPlaceMode(mode);
    setError("");
  }

  function handleSelectPlace(
    result: PlaceSearchResult,
  ) {
    if (loading || submitting.current) {
      return;
    }

    setSelectedPlace(result);
    setSavedPlace(null);
    setError("");
  }

  function handleRemovePlace() {
    if (loading || submitting.current) {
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

    if (submitting.current) {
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

    const normalizedStartTime =
      startTime ? `${startTime}:00` : null;

    const normalizedEndTime =
      endTime ? `${endTime}:00` : null;

    const conflict = findScheduleConflict(
      schedules,
      normalizedStartTime,
      normalizedEndTime,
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
          "선택한 장소를 저장하고 있습니다...",
        );

        const storedPlace =
          savedPlace ??
          (await createPlace(selectedPlace));

        setSavedPlace(storedPlace);

        placeName = storedPlace.name;
        placeId = storedPlace.id;
      } else {
        placeName = place.trim() || null;
      }

      stage = "schedule";

      setSubmitStatus(
        "일정을 저장하고 있습니다...",
      );

      const data: ScheduleCreateRequest = {
        title: normalizedTitle,
        start_time: normalizedStartTime,
        end_time: normalizedEndTime,
        place: placeName,
        place_id: placeId,
        memo: memo.trim() || null,
        order_index: nextOrderIndex,
      };

      await createSchedule(
        tripDayId,
        data,
      );

      onCreated();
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
            : "일정 생성 결과를 확인하지 못했습니다. 다시 제출하기 전에 최신 일정을 확인해 주세요.",
        );
      }
    } finally {
      submitting.current = false;
      setLoading(false);
      setSubmitStatus("");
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
                placeholder="예: 도톤보리"
                maxLength={200}
                disabled={loading}
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500"
              />

              <p className="mt-2 text-xs text-slate-500">
                장소 이름만 직접 저장합니다.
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
                검색한 장소는 일정 추가 시
                장소 정보와 함께 저장됩니다.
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
            disabled={loading}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "저장 중..."
              : "일정 추가"}
          </button>
        </div>
      </form>
    </section>
  );
}