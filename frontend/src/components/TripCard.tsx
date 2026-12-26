
import Link from "next/link";

import type { TripResponse } from "@/types/trip";

interface TripCardProps {
  trip: TripResponse;
}

function formatDate(date: string): string {
  return date.replaceAll("-", ".");
}

function getTripDuration(
  startDate: string,
  endDate: string,
): number {
  const start = Date.parse(startDate);
  const end = Date.parse(endDate);

  const millisecondsPerDay =
    1000 * 60 * 60 * 24;

  return (
    Math.round(
      (end - start) / millisecondsPerDay,
    ) + 1
  );
}

export default function TripCard({
  trip,
}: TripCardProps) {
  const duration = getTripDuration(
    trip.start_date,
    trip.end_date,
  );

  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="mb-5 flex items-center justify-between">
        <span
          aria-hidden="true"
          className="text-3xl"
        >
          ✈️
        </span>

        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          {duration === 1
            ? "당일 여행"
            : `${duration - 1}박 ${duration}일`}
        </span>
      </div>

      <h2 className="break-words text-xl font-bold text-slate-900">
        {trip.title}
      </h2>

      <div className="mt-4 space-y-3 text-sm text-slate-600">
        <p className="break-words">
          📍 {trip.destination}
        </p>

        <p>
          📅 {formatDate(trip.start_date)}
          {" ~ "}
          {formatDate(trip.end_date)}
        </p>
      </div>

      <div className="mt-auto pt-6">
        <div className="border-t border-slate-100 pt-4">
          <Link
            href={`/trips/${trip.id}`}
            aria-label={`${trip.title} 상세 보기`}
            className="inline-flex items-center text-sm font-semibold text-blue-600 transition hover:text-blue-800"
          >
            상세 보기 →
          </Link>
        </div>
      </div>
    </article>
  );
}
