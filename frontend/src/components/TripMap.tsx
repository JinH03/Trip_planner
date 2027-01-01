
"use client";

import dynamic from "next/dynamic";

import type {
  TripMapProps,
} from "@/types/map";


const TripMapClient = dynamic(
  () => import(
    "@/components/TripMapClient"
  ),
  {
    ssr: false,

    loading: () => (
      <div
        role="status"
        className="flex h-[420px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50"
      >
        <div className="flex flex-col items-center gap-3">

          <div
            aria-hidden="true"
            className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600"
          />

          <p className="text-sm text-slate-600">
            지도 컴포넌트를 불러오는 중입니다.
          </p>

        </div>
      </div>
    ),
  },
);


export default function TripMap({
  markers,
  selectedDay = "all",
}: TripMapProps) {

  if (markers.length === 0) {

    return (
      <div
        role="status"
        className="flex h-[420px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-6 text-center"
      >
        <p className="text-sm text-slate-500">
          지도에 표시할 수 있는 장소가 없습니다.
        </p>
      </div>
    );
  }

  return (
    <TripMapClient
      markers={markers}
      selectedDay={selectedDay}
    />
  );
}
