import { apiFetch } from "@/lib/api";

import type {
  ScheduleCreateRequest,
  ScheduleUpdateRequest,
  ScheduleResponse,
  ScheduleReorderRequest,
  ScheduleSortBy,
} from "@/types/schedule";

function getSchedulePath(
  tripDayId: number,
): string {
  return `/trip-days/${tripDayId}/schedules`;
}

export function getSchedules(
  tripDayId: number,
  sortBy: ScheduleSortBy = "manual",
): Promise<ScheduleResponse[]> {
  return apiFetch<ScheduleResponse[]>(
    `${getSchedulePath(tripDayId)}?sort_by=${sortBy}`,
    {
      method: "GET",
    },
    true,
  );
}

export function getSchedule(
  tripDayId: number,
  scheduleId: number,
): Promise<ScheduleResponse> {
  return apiFetch<ScheduleResponse>(
    `${getSchedulePath(tripDayId)}/${scheduleId}`,
    {
      method: "GET",
    },
    true,
  );
}

export function createSchedule(
  tripDayId: number,
  data: ScheduleCreateRequest,
): Promise<ScheduleResponse> {
  return apiFetch<ScheduleResponse>(
    getSchedulePath(tripDayId),
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
    true,
  );
}

export function updateSchedule(
  tripDayId: number,
  scheduleId: number,
  data: ScheduleUpdateRequest,
): Promise<ScheduleResponse> {
  return apiFetch<ScheduleResponse>(
    `${getSchedulePath(tripDayId)}/${scheduleId}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
    true,
  );
}

export function deleteSchedule(
  tripDayId: number,
  scheduleId: number,
): Promise<void> {
  return apiFetch<void>(
    `${getSchedulePath(tripDayId)}/${scheduleId}`,
    {
      method: "DELETE",
    },
    true,
  );
}

export function reorderSchedules(
  tripDayId: number,
  data: ScheduleReorderRequest,
): Promise<ScheduleResponse[]> {
  return apiFetch<ScheduleResponse[]>(
    `${getSchedulePath(tripDayId)}/reorder`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
    true,
  );
}