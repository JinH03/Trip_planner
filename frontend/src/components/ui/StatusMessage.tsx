"use client";

import type { ReactNode } from "react";

type StatusVariant =
  | "success"
  | "info"
  | "warning"
  | "error";

interface StatusMessageProps {
  variant?: StatusVariant;
  title?: string;
  message: string;
  onDismiss?: () => void;
  action?: ReactNode;
  loading?: boolean;
  className?: string;
}

const VARIANT_CLASSES = {
  success:
    "border-green-200 bg-green-50 text-green-800",

  info:
    "border-blue-200 bg-blue-50 text-blue-800",

  warning:
    "border-amber-200 bg-amber-50 text-amber-800",

  error:
    "border-red-200 bg-red-50 text-red-800",
} as const;

interface StatusIconProps {
  variant: StatusVariant;
  loading: boolean;
}

function StatusIcon({
  variant,
  loading,
}: StatusIconProps) {
  if (loading) {
    return (
      <span
        aria-hidden="true"
        className="
          h-5 w-5 shrink-0
          rounded-full border-2
          border-current border-t-transparent
          motion-safe:animate-spin
        "
      />
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 shrink-0"
    >
      {variant === "success" && (
        <>
          <circle cx="12" cy="12" r="9" />

          <path d="m8 12 3 3 5-6" />
        </>
      )}

      {variant === "info" && (
        <>
          <circle cx="12" cy="12" r="9" />

          <path d="M12 11v5" />

          <path d="M12 8h.01" />
        </>
      )}

      {variant === "warning" && (
        <>
          <path d="M12 3 22 20H2L12 3Z" />

          <path d="M12 9v4" />

          <path d="M12 17h.01" />
        </>
      )}

      {variant === "error" && (
        <>
          <circle cx="12" cy="12" r="9" />

          <path d="M12 8v4" />

          <path d="M12 16h.01" />
        </>
      )}
    </svg>
  );
}

export default function StatusMessage({
  variant = "info",
  title,
  message,
  onDismiss,
  action,
  loading = false,
  className = "",
}: StatusMessageProps) {
  const role =
    variant === "error"
      ? "alert"
      : "status";

  return (
    <div
      className={`
        flex items-start gap-3
        rounded-xl border p-4
        ${VARIANT_CLASSES[variant]}
        ${className}
      `}
    >
      {/* Status Icon */}
      <StatusIcon
        variant={variant}
        loading={loading}
      />

      {/* Message Content */}
      <div className="min-w-0 flex-1">
        <div
          role={role}
          aria-atomic="true"
        >
          {title && (
            <p className="break-words text-sm font-semibold">
              {title}
            </p>
          )}

          <p
            className={`
              break-words text-sm
              leading-relaxed
              ${title ? "mt-1" : ""}
            `}
          >
            {message}
          </p>
        </div>

        {/* Optional Action */}
        {action && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {action}
          </div>
        )}
      </div>

      {/* Dismiss Button */}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="알림 메시지 닫기"
          className="
            inline-flex h-11 w-11
            shrink-0 items-center
            justify-center rounded-lg
            transition hover:bg-black/5
            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-current
          "
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            className="h-4 w-4"
          >
            <path d="m6 6 12 12" />

            <path d="M18 6 6 18" />
          </svg>
        </button>
      )}
    </div>
  );
}