"use client";

import { useState } from "react";

import TripMap from "@/components/TripMap";

import {
  filterMapMarkers,
  getDayColor,
} from "@/utils/map";

import type {
  MapDayFilter,
  TripMapSectionProps,
} from "@/types/map";

export default function TripMapSection({
  days,
  markers,
  totalScheduleCount,
}: TripMapSectionProps) {
  const [selectedDay, setSelectedDay] =
    useState<MapDayFilter>("all");

  const activeDay: MapDayFilter =
    selectedDay === "all" ||
    days.some(
      (day) => day.id === selectedDay,
    )
      ? selectedDay
      : "all";

  const validMarkers = filterMapMarkers(
    markers,
    "all",
  );

  const filteredMarkers = filterMapMarkers(
    validMarkers,
    activeDay,
  );

  const excludedCount = Math.max(
    0,
    totalScheduleCount - validMarkers.length,
  );

  const visibleDays = days.filter(
    (day) =>
      activeDay === "all" ||
      day.id === activeDay,
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            여행 일정 지도
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            날짜별 방문 장소를 지도에서 확인하세요.
          </p>
        </div>

        <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700">
          {filteredMarkers.length}개 일정 표시
        </span>
      </div>

      <div
        role="group"
        aria-label="지도 날짜 필터"
        className="mt-6 flex flex-wrap gap-2"
      >
        <button
          type="button"
          aria-pressed={activeDay === "all"}
          onClick={() => setSelectedDay("all")}
          className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${
            activeDay === "all"
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          전체 ({validMarkers.length})
        </button>

        {days.map((day) => {
          const count = validMarkers.filter(
            (marker) =>
              marker.dayId === day.id,
          ).length;

          const selected =
            activeDay === day.id;

          return (
            <button
              key={day.id}
              type="button"
              aria-pressed={selected}
              onClick={() =>
                setSelectedDay(day.id)
              }
              className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition ${
                selected
                  ? "border-blue-600 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span
                aria-hidden="true"
                className="h-3 w-3 rounded-full"
                style={{
                  backgroundColor: getDayColor(
                    day.dayNumber,
                  ),
                }}
              />

              DAY {day.dayNumber} ({count})
            </button>
          );
        })}
      </div>

      {excludedCount > 0 && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          전체 일정 중 {excludedCount}개는
          연결된 장소 또는 유효한 좌표가 없어
          지도에서 제외되었습니다.
        </div>
      )}

      <div className="mt-5">
        <TripMap markers={filteredMarkers} selectedDay={activeDay} />
      </div>

      <div className="mt-5 flex flex-wrap gap-4">
        {visibleDays.map((day) => (
          <div
            key={day.id}
            className="flex items-center gap-2 text-xs text-slate-600"
          >
            <span
              aria-hidden="true"
              className="h-3 w-3 rounded-full"
              style={{
                backgroundColor: getDayColor(
                  day.dayNumber,
                ),
              }}
            />

            <span>
              DAY {day.dayNumber}
              {" · "}
              {day.date}
            </span>
          </div>
        ))}
      </div>

      <p className="mt-4 text-xs text-slate-400">
        마커 번호는 해당 날짜의 수동 일정
        순서를 의미합니다.
      </p>
    </section>
  );
}