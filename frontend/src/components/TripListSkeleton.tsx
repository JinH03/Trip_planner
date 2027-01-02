interface TripListSkeletonProps {
  count?: number;
}

export default function TripListSkeleton({
  count = 6,
}: TripListSkeletonProps) {
  return (
    <div role="status">
      <span className="sr-only">
        여행 목록을 불러오고 있습니다.
      </span>

      <div
        aria-hidden="true"
        className="
          grid grid-cols-1 gap-6
          sm:grid-cols-2
          lg:grid-cols-3
        "
      >
        {Array.from({ length: count }, (_, index) => (
          <div
            key={index}
            className="
              rounded-2xl border border-slate-200
              bg-white p-6 shadow-sm
              motion-safe:animate-pulse
            "
          >
            <div className="flex items-center justify-between">
              <div className="h-12 w-12 rounded-xl bg-slate-200" />

              <div className="h-6 w-20 rounded-full bg-slate-200" />
            </div>

            <div className="mt-5 h-6 w-3/4 rounded bg-slate-200" />

            <div className="mt-3 h-4 w-1/2 rounded bg-slate-200" />

            <div className="mt-4 h-4 w-5/6 rounded bg-slate-200" />

            <div className="my-5 border-t border-slate-100" />

            <div className="h-11 w-full rounded-lg bg-slate-200" />
          </div>
        ))}
      </div>
    </div>
  );
}