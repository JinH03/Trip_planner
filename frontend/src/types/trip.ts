import type {
  ScheduleResponse,
} from "@/types/schedule";

export type {
  ScheduleResponse,
} from "@/types/schedule";

export interface TripCreateRequest {
  title: string;
  destination: string;
  start_date: string;
  end_date: string;
}

export type TripUpdateRequest =
  TripCreateRequest;

export interface TripResponse {
  id: number;
  title: string;
  destination: string;
  start_date: string;
  end_date: string;
  created_at: string;
  destination_latitude: number | null;
  destination_longitude: number | null;
}

export interface TripDayWithSchedules {
  id: number;
  trip_id: number;
  day_number: number;
  date: string;
  created_at: string;
  schedules: ScheduleResponse[];
}

export interface TripDetailResponse {
  id: number;
  title: string;
  destination: string;
  start_date: string;
  end_date: string;
  created_at: string;
  days: TripDayWithSchedules[];
}