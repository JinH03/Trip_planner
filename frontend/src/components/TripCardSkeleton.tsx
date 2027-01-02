import Skeleton from "@/components/ui/Skeleton";

export default function TripCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="
        flex h-full flex-col
        rounded-2xl
        border border-slate-200
        bg-white p-6
        shadow-sm
      "
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-10 w-10" />

        <Skeleton
          variant="circle"
          className="h-7 w-20"
        />
      </div>

      {/* Trip title */}
      <Skeleton
        variant="text"
        className="mt-5 h-6 w-4/5"
      />

      {/* Destination */}
      <Skeleton
        variant="text"
        className="mt-4 h-4 w-3/5"
      />

      {/* Travel dates */}
      <Skeleton
        variant="text"
        className="mt-3 h-4 w-full"
      />

      {/* Created date */}
      <Skeleton
        variant="text"
        className="mt-3 h-3 w-1/2"
      />

      {/* Footer */}
      <div className="mt-auto pt-6">
        <div className="border-t border-slate-100 pt-4">
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    </div>
  );
}