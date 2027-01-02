interface LoadingStateProps {
  message?: string;
  size?: "sm" | "md" | "lg";
  layout?: "inline" | "block";
  className?: string;
}

const SPINNER_SIZES = {
  sm: "h-4 w-4 border-2",
  md: "h-6 w-6 border-2",
  lg: "h-10 w-10 border-4",
} as const;

export default function LoadingState({
  message = "불러오는 중입니다...",
  size = "md",
  layout = "block",
  className = "",
}: LoadingStateProps) {
  const layoutClass =
    layout === "inline"
      ? "flex-row gap-3"
      : "flex-col gap-4 py-12";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`
        flex items-center justify-center
        ${layoutClass}
        ${className}
      `}
    >
      <span
        aria-hidden="true"
        className={`
          shrink-0 rounded-full
          border-slate-200
          border-t-blue-600
          motion-safe:animate-spin
          ${SPINNER_SIZES[size]}
        `}
      />

      <p className="text-sm text-slate-600">
        {message}
      </p>
    </div>
  );
}