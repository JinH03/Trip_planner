import type { PlaceResponse } from "@/types/place";

export interface ScheduleCreateRequest {
  title: string;
  start_time?: string | null;
  end_time?: string | null;
  place?: string | null;
  place_id?: number | null;
  memo?: string | null;
  order_index?: number;
}

export type ScheduleUpdateRequest =
  ScheduleCreateRequest;

export interface ScheduleResponse {
  id: number;
  trip_day_id: number;
  title: string;
  start_time: string | null;
  end_time: string | null;
  place: string | null;
  place_id: number | null;
  place_info: PlaceResponse | null;
  memo: string | null;
  order_index: number;
  created_at: string;
}

export interface ScheduleOrderItem {
  schedule_id: number;
  order_index: number;
}

export interface ScheduleReorderRequest {
  schedules: ScheduleOrderItem[];
}

export type ScheduleSortBy =
  "manual" | "time";