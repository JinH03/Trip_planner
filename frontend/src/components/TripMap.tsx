"use client";

import dynamic from "next/dynamic";

import type {
  TripMapProps,
} from "@/types/map";

const TripMapClient = dynamic(
  () => import("@/components/TripMapClient"),
  {
    ssr: false,

    loading: () => (
      <div
        role="status"
        className="flex h-[420px] items-center justify-center rounded-xl bg-slate-100"
      >
        <div className="text-center">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />

          <p className="text-sm text-slate-500">
            지도를 불러오고 있습니다...
          </p>
        </div>
      </div>
    ),
  },
);

export default function TripMap({
  markers,
}: TripMapProps) {
  if (markers.length === 0) {
    return (
      <div
        role="status"
        className="flex h-[420px] items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center"
      >
        <div>
          <span
            aria-hidden="true"
            className="text-4xl"
          >
            🗺️
          </span>

          <p className="mt-4 font-semibold text-slate-700">
            지도에 표시할 장소가 없습니다.
          </p>

          <p className="mt-2 text-sm text-slate-500">
            다른 날짜를 선택하거나 좌표가 있는
            장소를 일정에 추가해 주세요.
          </p>
        </div>
      </div>
    );
  }

  return (
    <TripMapClient markers={markers} />
  );
}