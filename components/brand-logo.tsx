import { cn } from "@/lib/utils";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "h-9 w-9 rounded-xl",
  md: "h-11 w-11 rounded-2xl",
  lg: "h-14 w-14 rounded-2xl",
};

const SVG_CLASSES = {
  sm: "h-5 w-5",
  md: "h-6 w-6",
  lg: "h-7 w-7",
};

export function BrandLogo({ size = "sm", className }: BrandLogoProps) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-700 text-white shadow-md shadow-emerald-600/25 ring-1 ring-white/25",
        SIZE_CLASSES[size],
        className
      )}
    >
      {/* Subtle top-left specular sheen */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-2 -left-2 h-6 w-6 rounded-full bg-white/30 blur-md"
      />
      {/* Custom geometric vault / ledger M mark */}
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn("relative z-10", SVG_CLASSES[size])}
        aria-hidden="true"
      >
        <path
          d="M4.5 17.5V8.2C4.5 7.25 5.65 6.78 6.32 7.45L12 13.13L17.68 7.45C18.35 6.78 19.5 7.25 19.5 8.2V17.5"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="6.25" r="1.75" fill="currentColor" />
      </svg>
    </span>
  );
}
