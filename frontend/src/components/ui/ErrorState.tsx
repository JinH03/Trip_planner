"use client";

interface ErrorStateProps {
  title?: string;
  message: string;
  description?: string;
  layout?: "block" | "inline";
  onRetry?: () => void;
  retryLabel?: string;
  retrying?: boolean;
  disabled?: boolean;
  className?: string;
}

export default function ErrorState({
  title = "문제가 발생했습니다.",
  message,
  description,
  layout = "block",
  onRetry,
  retryLabel = "다시 시도",
  retrying = false,
  disabled = false,
  className = "",
}: ErrorStateProps) {
  const isBlock = layout === "block";

  const isRetryDisabled =
    disabled || retrying;

  return (
    <div
      className={`
        rounded-xl border border-red-200
        bg-red-50
        ${isBlock ? "p-8 text-center" : "p-4"}
        ${className}
      `}
    >
      <div
        role="alert"
        className={`
          flex gap-3
          ${
            isBlock
              ? "flex-col items-center"
              : "items-start"
          }
        `}
      >
        {/* Error Icon */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`
            shrink-0 text-red-600
            ${isBlock ? "h-10 w-10" : "h-6 w-6"}
          `}
        >
          <circle cx="12" cy="12" r="9" />

          <path d="M12 8v4" />

          <path d="M12 16h.01" />
        </svg>

        {/* Error Content */}
        <div className="min-w-0">
          <p
            className={`
              break-words font-semibold
              text-red-800
              ${isBlock ? "text-lg" : "text-sm"}
            `}
          >
            {title}
          </p>

          <p
            className="
              mt-2 break-words text-sm
              leading-relaxed text-red-700
            "
          >
            {message}
          </p>

          {description && (
            <p
              className="
                mt-2 break-words text-sm
                leading-relaxed text-red-700
              "
            >
              {description}
            </p>
          )}
        </div>
      </div>

      {/* Retry Action */}
      {onRetry && (
        <div
          className={`
            mt-4 flex
            ${
              isBlock
                ? "justify-center"
                : "justify-start"
            }
          `}
        >
          <button
            type="button"
            onClick={onRetry}
            disabled={isRetryDisabled}
            className="
              inline-flex min-h-11
              items-center justify-center
              gap-2 rounded-lg
              bg-red-600 px-4 py-2.5
              text-sm font-semibold text-white
              transition hover:bg-red-700
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-red-600
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >
            {retrying && (
              <span
                aria-hidden="true"
                className="
                  h-4 w-4 rounded-full
                  border-2 border-white/40
                  border-t-white
                  motion-safe:animate-spin
                "
              />
            )}

            {retrying
              ? "다시 불러오는 중..."
              : retryLabel}
          </button>
        </div>
      )}

      {retrying && (
        <p role="status" className="sr-only">
          다시 불러오는 중입니다.
        </p>
      )}
    </div>
  );
}