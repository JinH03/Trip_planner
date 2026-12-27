import type {
  ScheduleResponse,
} from "@/types/schedule";

function timeToSeconds(time: string): number {
  const [hours, minutes, seconds = 0] =
    time.split(":").map(Number);

  return hours * 3600 + minutes * 60 + seconds;
}

export function findScheduleConflict(
  schedules: ScheduleResponse[],
  startTime: string | null,
  endTime: string | null,
  excludeScheduleId?: number,
): ScheduleResponse | undefined {
  if (!startTime || !endTime) {
    return undefined;
  }

  const start = timeToSeconds(startTime);
  const end = timeToSeconds(endTime);

  return schedules.find((schedule) => {
    if (schedule.id === excludeScheduleId) {
      return false;
    }

    if (
      !schedule.start_time ||
      !schedule.end_time
    ) {
      return false;
    }

    const existingStart =
      timeToSeconds(schedule.start_time);

    const existingEnd =
      timeToSeconds(schedule.end_time);

    return (
      existingStart < end &&
      existingEnd > start
    );
  });
}

export function sortSchedulesByManual(
  schedules: ScheduleResponse[],
): ScheduleResponse[] {
  return [...schedules].sort(
    (a, b) =>
      a.order_index - b.order_index ||
      a.id - b.id,
  );
}

export function sortSchedulesByTime(
  schedules: ScheduleResponse[],
): ScheduleResponse[] {
  return [...schedules].sort((a, b) => {
    const aTime = a.start_time
      ? timeToSeconds(a.start_time)
      : Infinity;

    const bTime = b.start_time
      ? timeToSeconds(b.start_time)
      : Infinity;

    if (aTime !== bTime) {
      return aTime - bTime;
    }

    return (
      a.order_index - b.order_index ||
      a.id - b.id
    );
  });
}

export function getScheduleErrorMessage(
  message: string,
): string {
  switch (message) {
    case "Schedule time conflicts with an existing schedule":
      return "기존 일정과 시간이 겹칩니다.";

    case "Duplicate schedule_id is not allowed":
      return "중복된 일정 ID가 존재합니다.";

    case "Duplicate order_index is not allowed":
      return "중복된 일정 순서가 존재합니다.";

    case "One or more schedules are invalid":
      return "유효하지 않은 일정이 포함되어 있습니다.";

    case "Invalid place_id":
      return "유효하지 않은 장소입니다.";

    default:
      return message;
  }
}