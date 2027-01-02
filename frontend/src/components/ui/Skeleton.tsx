interface SkeletonProps {
  className?: string;
  variant?: "rectangle" | "circle" | "text";
  animate?: boolean;
}

const VARIANT_CLASSES = {
  rectangle: "rounded-lg",
  circle: "rounded-full",
  text: "rounded",
} as const;

export default function Skeleton({
  className = "",
  variant = "rectangle",
  animate = true,
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`
        bg-slate-200
        ${VARIANT_CLASSES[variant]}
        ${animate ? "motion-safe:animate-pulse" : ""}
        ${className}
      `}
    />
  );
}