import type { Metadata } from "next";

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
};

const CREATED_AT =
  "2027-01-01T00:00:00Z";

function createTestSchedule(
  id: number,
  dayId: number,
  orderIndex: number,
  title: string,
  placeName: string,
  latitude: number | null,
  longitude: number | null,
  startTime: string | null,
  endTime: string | null,
): ScheduleResponse {
  return {
    id,
    trip_day_id: dayId,
    title,
    start_time: startTime,
    end_time: endTime,
    place: placeName,

    place_id:
      latitude !== null &&
      longitude !== null
        ? id
        : null,

    place_info:
      latitude !== null &&
      longitude !== null
        ? {
            id,
            name: placeName,
            address: "서울특별시",
            latitude,
            longitude,
            category: "tourist_attraction",
            external_place_id: null,
            source: "manual",
            created_at: CREATED_AT,
          }
        : null,

    memo: "지도 기능 테스트 일정",
    order_index: orderIndex,
    created_at: CREATED_AT,
  };
}

const TEST_DAYS: TripDayWithSchedules[] = [
  {
    id: 1,
    trip_id: 1,
    day_number: 1,
    date: "2027-02-01",
    created_at: CREATED_AT,

    schedules: [
      createTestSchedule(
        1,
        1,
        0,
        "경복궁 관람",
        "경복궁",
        37.5796,
        126.9770,
        "09:00:00",
        "10:30:00",
      ),

      createTestSchedule(
        2,
        1,
        3,
        "호텔 휴식",
        "호텔",
        null,
        null,
        "11:00:00",
        "12:00:00",
      ),

      createTestSchedule(
        3,
        1,
        7,
        "광화문 방문",
        "광화문",
        37.5759,
        126.9769,
        "13:00:00",
        "14:00:00",
      ),
    ],
  },

  {
    id: 2,
    trip_id: 1,
    day_number: 2,
    date: "2027-02-02",
    created_at: CREATED_AT,

    schedules: [
      createTestSchedule(
        4,
        2,
        0,
        "서울역 방문",
        "서울역",
        37.5547,
        126.9707,
        "10:00:00",
        "11:00:00",
      ),

      createTestSchedule(
        5,
        2,
        1,
        "남산 관광",
        "남산서울타워",
        37.5512,
        126.9882,
        "14:00:00",
        "16:00:00",
      ),
    ],
  },

  {
    id: 3,
    trip_id: 1,
    day_number: 3,
    date: "2027-02-03",
    created_at: CREATED_AT,
    schedules: [],
  },

  {
    id: 4,
    trip_id: 1,
    day_number: 4,
    date: "2027-02-04",
    created_at: CREATED_AT,

    schedules: [
      createTestSchedule(
        6,
        4,
        0,
        "서울시청 방문",
        "서울시청",
        37.5663,
        126.9779,
        "10:00:00",
        "11:00:00",
      ),
    ],
  },
];

export default function MapTestPage() {
  const markers =
    buildTripMapMarkers(TEST_DAYS);

  const days = getMapDays(TEST_DAYS);

  const totalScheduleCount =
    getTotalScheduleCount(TEST_DAYS);

  return (
    <section className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="text-3xl font-bold text-slate-900">
        여행 일정 지도 테스트
      </h1>

      <p className="mt-3 text-slate-500">
        날짜별 필터링, 일정 순서 및 지도
        자동 확대 테스트 페이지입니다.
      </p>

      <div className="mt-6">
        <TripMapSection
          days={days}
          markers={markers}
          totalScheduleCount={
            totalScheduleCount
          }
        />
      </div>
    </section>
  );
}