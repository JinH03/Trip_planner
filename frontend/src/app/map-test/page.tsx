
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TripMapSection from
  "@/components/TripMapSection";

import {
  buildTripMapMarkers,
  getMapDays,
  getTotalScheduleCount,
} from "@/utils/map";

import type {
  TripDayWithSchedules,
} from "@/types/trip";

import type {
  ScheduleResponse,
} from "@/types/schedule";


export const metadata: Metadata = {
  title: "지도 테스트",
  description: "여행 지도 그룹 마커 테스트",
};


const CREATED_AT = "2026-12-31T00:00:00Z";


interface TestScheduleParams {
  id: number;
  dayId: number;
  title: string;
  placeName: string;
  orderIndex: number;

  latitude: number | null;
  longitude: number | null;

  startTime?: string;
  endTime?: string;
}


function createTestSchedule({
  id,
  dayId,
  title,
  placeName,
  orderIndex,
  latitude,
  longitude,
  startTime,
  endTime,
}: TestScheduleParams): ScheduleResponse {

  const hasCoordinates =
    latitude !== null &&
    longitude !== null;

  return {
    id,

    trip_day_id: dayId,

    title,

    start_time: startTime ?? null,

    end_time: endTime ?? null,

    place: hasCoordinates
      ? null
      : placeName,

    place_id: hasCoordinates
      ? id
      : null,

    memo: "지도 기능 검증용 테스트 일정",

    order_index: orderIndex,

    created_at: CREATED_AT,

    place_info: hasCoordinates
      ? {
          id,

          name: placeName,

          address: "서울특별시",

          latitude,

          longitude,

          category: "tourist_attraction",

          external_place_id: null,

          source: "manual",

          attributions: [],

          created_at: CREATED_AT,
        }
      : null,
  };
}


const TEST_DAYS: TripDayWithSchedules[] = [
  {
    id: 1,
    trip_id: 1,
    day_number: 1,
    date: "2027-01-01",
    created_at: CREATED_AT,

    schedules: [
      createTestSchedule({
        id: 1,
        dayId: 1,
        title: "경복궁 오전 관람",
        placeName: "경복궁",
        orderIndex: 0,
        latitude: 37.5796,
        longitude: 126.977,
        startTime: "09:00:00",
        endTime: "11:00:00",
      }),

      createTestSchedule({
        id: 2,
        dayId: 1,
        title: "숙소 체크인",
        placeName: "테스트 숙소",
        orderIndex: 1,
        latitude: null,
        longitude: null,
      }),

      createTestSchedule({
        id: 3,
        dayId: 1,
        title: "경복궁 오후 관람",
        placeName: "경복궁",
        orderIndex: 2,
        latitude: 37.5796,
        longitude: 126.977,
        startTime: "14:00:00",
        endTime: "16:00:00",
      }),

      createTestSchedule({
        id: 4,
        dayId: 1,
        title: "광화문 산책",
        placeName: "광화문",
        orderIndex: 3,
        latitude: 37.5759,
        longitude: 126.9769,
      }),
    ],
  },

  {
    id: 2,
    trip_id: 1,
    day_number: 2,
    date: "2027-01-02",
    created_at: CREATED_AT,

    schedules: [
      createTestSchedule({
        id: 5,
        dayId: 2,
        title: "경복궁 재방문",
        placeName: "경복궁",
        orderIndex: 0,
        latitude: 37.5796,
        longitude: 126.977,
      }),

      createTestSchedule({
        id: 6,
        dayId: 2,
        title: "서울역 도착",
        placeName: "서울역",
        orderIndex: 1,
        latitude: 37.5547,
        longitude: 126.9707,
      }),

      createTestSchedule({
        id: 7,
        dayId: 2,
        title: "서울역 식사",
        placeName: "서울역",
        orderIndex: 2,
        latitude: 37.5547,
        longitude: 126.9707,
      }),
    ],
  },

  {
    id: 3,
    trip_id: 1,
    day_number: 3,
    date: "2027-01-03",
    created_at: CREATED_AT,
    schedules: [],
  },

  {
    id: 4,
    trip_id: 1,
    day_number: 4,
    date: "2027-01-04",
    created_at: CREATED_AT,

    schedules: [
      createTestSchedule({
        id: 8,
        dayId: 4,
        title: "서울시청 방문",
        placeName: "서울시청",
        orderIndex: 0,
        latitude: 37.5663,
        longitude: 126.9779,
      }),
    ],
  },
];


export default function MapTestPage() {

  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const days = getMapDays(TEST_DAYS);

  const markers =
    buildTripMapMarkers(TEST_DAYS);

  const totalScheduleCount =
    getTotalScheduleCount(TEST_DAYS);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-10">

      <header className="space-y-2">

        <h1 className="text-3xl font-bold text-slate-900">
          여행 지도 테스트
        </h1>

        <p className="text-sm text-slate-600">
          동일 좌표 그룹화 및 날짜 필터 검증
        </p>

      </header>

      <section className="rounded-xl border border-blue-200 bg-blue-50 p-4">

        <h2 className="font-semibold text-blue-900">
          테스트 데이터 안내
        </h2>

        <div className="mt-2 space-y-1 text-sm text-blue-800">

          <p>전체 일정: 8개</p>

          <p>좌표가 있는 일정: 7개</p>

          <p>전체 지도 마커: 4개</p>

          <p>경복궁 그룹: 일정 3개</p>

          <p>서울역 그룹: 일정 2개</p>

          <p>Day 3: 일정 없음</p>

        </div>

      </section>

      <TripMapSection
        days={days}
        markers={markers}
        totalScheduleCount={
          totalScheduleCount
        }
      />

    </main>
  );
}
