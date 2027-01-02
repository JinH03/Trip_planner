import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  size?: "sm" | "md" | "lg";
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

const SIZE_CLASSES = {
  sm: "px-4 py-8",
  md: "px-6 py-12",
  lg: "px-6 py-20",
} as const;

const ICON_SIZE_CLASSES = {
  sm: "h-12 w-12 text-2xl",
  md: "h-16 w-16 text-3xl",
  lg: "h-20 w-20 text-4xl",
} as const;

const TITLE_SIZE_CLASSES = {
  sm: "text-base",
  md: "text-lg",
  lg: "text-xl",
} as const;

export default function EmptyState({
  title,
  description,
  icon,
  action,
  size = "md",
  headingLevel = 2,
  className = "",
}: EmptyStateProps) {
  const Heading =
    headingLevel === 2
      ? "h2"
      : headingLevel === 3
        ? "h3"
        : "h4";

  return (
    <div
      className={`
        min-w-0 rounded-2xl
        border border-dashed border-slate-300
        bg-white text-center
        ${SIZE_CLASSES[size]}
        ${className}
      `}
    >
      {icon && (
        <div
          aria-hidden="true"
          className={`
            mx-auto mb-5 flex
            items-center justify-center
            rounded-full bg-slate-100
            text-slate-500
            ${ICON_SIZE_CLASSES[size]}
          `}
        >
          {icon}
        </div>
      )}

      <Heading
        className={`
          wrap-anywhere font-bold
          text-slate-900
          ${TITLE_SIZE_CLASSES[size]}
        `}
      >
        {title}
      </Heading>

      {description && (
        <p
          className="
            mx-auto mt-2 max-w-md
            wrap-anywhere text-sm
            leading-relaxed text-slate-600
          "
        >
          {description}
        </p>
      )}

      {action && (
        <div
          className="
            mt-6 flex flex-wrap
            items-center justify-center gap-3
          "
        >
          {action}
        </div>
      )}
    </div>
  );
}