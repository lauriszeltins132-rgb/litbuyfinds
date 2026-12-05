"use client";

import type { Product } from "@/lib/types";

type ProductSaveSignalProps = {
  product: Product;
  isSaved: boolean;
  /** When provided, the whole signal acts as the save control. */
  onToggleSave?: () => void;
  compact?: boolean;
  className?: string;
};

/**
 * Personal save (wishlist) control. No public save count: the site has no reliable
 * per-product save data, so it only shows this visitor's own state.
 */
export default function ProductSaveSignal({
  isSaved,
  onToggleSave,
  compact = false,
  className = "",
}: ProductSaveSignalProps) {
  const label = isSaved ? "Saved" : "Save";
  const classes = [
    "product-save-signal",
    compact ? "product-save-signal--compact" : "",
    isSaved ? "product-save-signal--saved" : "",
    onToggleSave ? "product-save-signal--interactive" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (onToggleSave) {
    return (
      <button
        type="button"
        onClick={onToggleSave}
        aria-pressed={isSaved}
        aria-label={isSaved ? "Remove from saved" : "Save"}
        className={classes}
      >
        <span aria-hidden>❤️</span>
        <span>{label}</span>
      </button>
    );
  }

  return (
    <p className={classes}>
      <span aria-hidden>❤️</span>
      <span>{label}</span>
    </p>
  );
}
