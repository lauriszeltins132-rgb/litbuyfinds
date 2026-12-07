import FreshnessTime from "@/components/FreshnessTime";
import type { ContentFreshnessVariant } from "@/lib/freshness-dates";

export type { ContentFreshnessVariant };

type ContentFreshnessProps = {
  variant: ContentFreshnessVariant;
  display?: "inline" | "badge" | "block";
  className?: string;
};

export default function ContentFreshness({
  variant,
  display = "inline",
  className = "",
}: ContentFreshnessProps) {
  if (display === "badge") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent/8 px-2.5 py-1 text-xs font-semibold text-accent ${className}`}
      >
        <FreshnessTime variant={variant} />
      </span>
    );
  }

  if (display === "block") {
    return (
      <p className={`text-xs leading-relaxed text-muted ${className}`}>
        <FreshnessTime variant={variant} />
      </p>
    );
  }

  return (
    <span className={`text-xs text-muted ${className}`}>
      <FreshnessTime variant={variant} />
    </span>
  );
}

export function getUpdateFrequencyFreshnessVariant(
  frequency: "daily" | "weekly" | "monthly" | "static" | undefined
): ContentFreshnessVariant | undefined {
  switch (frequency) {
    case "daily":
      return "updated-daily";
    case "weekly":
      return "updated-weekly";
    default:
      return undefined;
  }
}
