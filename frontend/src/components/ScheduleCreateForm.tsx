"use client";

import { useId, useRef, useState } from "react";
import type { FormEvent } from "react";

import PlaceSearch from "@/components/PlaceSearch";
import SelectedPlaceCard from "@/components/SelectedPlaceCard";
import FavoritePlacePicker from "@/components/FavoritePlacePicker";
import LivePlaceInfo from "@/components/LivePlaceInfo";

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

type PlaceMode = "manual" | "search" | "favorite";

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

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitStatus, setSubmitStatus] = useState("");

  const submitting = useRef(false);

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

    if (submitting.current) {
      return;
    }

    setError("");

    const normalizedTitle = title.trim();
    const normalizedPlace = place.trim();
    const normalizedMemo = memo.trim();

    // 1. 제목 검증

    if (!normalizedTitle) {
      setError("일정 제목을 입력해 주세요.");
      return;
    }

    if (normalizedTitle.length > 200) {
      setError("제목은 200자 이하여야 합니다.");
      return;
    }

    // 2. 시간 검증

    if (startTime && endTime && endTime <= startTime) {
      setError("종료 시간은 시작 시간보다 늦어야 합니다.");
      return;
    }

    // 3. 직접 입력 장소 검증

    if (
      placeMode === "manual" &&
      normalizedPlace.length > 200
    ) {
      setError("장소는 200자 이하여야 합니다.");
      return;
    }

    // 4. 메모 검증

    if (normalizedMemo.length > 500) {
      setError("메모는 500자 이하여야 합니다.");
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
        setError("선택한 장소 이름이 유효하지 않습니다.");
        return;
      }
    }

    // 6. 시간 정규화

    const normalizedStartTime =
      startTime ? `${startTime}:00` : null;

    const normalizedEndTime =
      endTime ? `${endTime}:00` : null;

    // 7. 일정 충돌 검사

    const conflict = findScheduleConflict(
      schedules,
      normalizedStartTime,
      normalizedEndTime,
    );

    if (conflict) {
      setError(`"${conflict.title}" 일정과 시간이 겹칩니다.`);
      return;
    }

    // 8. 중복 제출 방지

    submitting.current = true;
    setLoading(true);

    let placeName: string | null = null;
    let placeId: number | null = null;

    let stage: "place" | "schedule" = "schedule";

    try {
      // 9. 장소 참조 저장

      if (placeMode !== "manual" && selectedPlace) {
        stage = "place";

        setSubmitStatus(
          savedPlace
            ? "기존 장소를 연결하고 있습니다..."
            : "장소 참조를 저장하고 있습니다...",
        );

        const storedPlace =
          savedPlace ??
          (await createPlace(selectedPlace));

        setSavedPlace(storedPlace);

        // 연결된 장소 이름은 중복 저장하지 않는다.
        placeName = null;
        placeId = storedPlace.id;
      } else {
        // 직접 입력한 장소만 문자열로 저장한다.
        placeName = normalizedPlace || null;
        placeId = null;
      }

      // 10. 일정 생성

      stage = "schedule";

      setSubmitStatus("일정을 저장하고 있습니다...");

      const data: ScheduleCreateRequest = {
        title: normalizedTitle,
        start_time: normalizedStartTime,
        end_time: normalizedEndTime,
        place: placeName,
        place_id: placeId,
        memo: normalizedMemo || null,
        order_index: nextOrderIndex,
      };

      await createSchedule(tripDayId, data);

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
        aria-busy={loading}
        className="space-y-4"
      >
        {/* 일정 제목 */}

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

        {/* 시작 및 종료 시간 */}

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

        {/* 장소 입력 방식 */}

        <div className="space-y-3">
          <p className="text-sm font-medium text-slate-700">
            장소 입력 방식
          </p>

          <div className="grid grid-cols-3 gap-2">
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
                disabled={loading}
                onClick={() =>
                  handlePlaceModeChange(value)
                }
                className={`rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 ${
                  placeMode === value
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-300 bg-white text-slate-600"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* 직접 입력 */}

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
                직접 입력한 장소 이름을 저장합니다.
              </p>
            </div>

          /* 선택된 기존 장소 */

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

          /* 장소 검색 */

          ) : placeMode === "search" ? (
            <PlaceSearch
              tripId={tripId}
              disabled={loading}
              onSelect={handleSelectPlace}
            />

          /* 즐겨찾기 선택 */

          ) : (
            <FavoritePlacePicker
              disabled={loading}
              onSelect={handleSelectFavorite}
            />
          )}

          {placeMode !== "manual" && (
            <p className="text-xs text-slate-500">
              장소 참조를 일정에 연결하며,
              Google 장소 정보는 실시간으로 조회합니다.
            </p>
          )}
        </div>

        {/* 메모 */}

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

        {/* 저장 상태 */}

        {submitStatus && (
          <p
            role="status"
            className="rounded-lg bg-blue-100 p-3 text-sm text-blue-700"
          >
            {submitStatus}
          </p>
        )}

        {/* 오류 메시지 */}

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
          >
            {error}
          </p>
        )}

        {/* 버튼 */}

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
            {loading ? "저장 중..." : "일정 추가"}
          </button>
        </div>
      </form>
    </section>
  );
}