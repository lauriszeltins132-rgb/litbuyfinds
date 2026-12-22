import { getCardDisplayProps } from "./card-props";
import { hasExactPrice } from "./pricing";
import { getProductQualityBreakdown } from "./product-quality-score";
import { BADGE_LABELS, badgeClassName } from "./product-badge-ui";
import type { Product, ProductBadgeKind } from "./types";

export type ProductBadge = {
  kind: ProductBadgeKind;
  label: string;
  priority: number;
};

export { badgeClassName };

// Same editor's-pick list as the product cards (built with card props), so card and modal agree
// and the client bundle does not need the whole catalog.
function isEditorsPick(productId: string): boolean {
  return Boolean(
    getCardDisplayProps(productId)?.badges.some((badge) => badge.kind === "editors-pick")
  );
}

type BadgeOptions = {
  showTrendingScore?: boolean;
  maxBadges?: number;
  /** Future: manual overrides from catalog */
  manualBadges?: ProductBadgeKind[];
};

export function getProductBadges(
  product: Product,
  options: BadgeOptions = {}
): ProductBadge[] {
  const maxBadges = options.maxBadges ?? 2;
  const badges: ProductBadge[] = [];
  const breakdown = getProductQualityBreakdown(product);

  if (product.qc_link) {
    badges.push({ kind: "qc", label: BADGE_LABELS.qc, priority: 6 });
  }

  if (options.manualBadges?.length) {
    for (const kind of options.manualBadges) {
      badges.push({ kind, label: BADGE_LABELS[kind], priority: 0 });
    }
  } else if (product.manual_badges?.length) {
    for (const kind of product.manual_badges) {
      badges.push({ kind, label: BADGE_LABELS[kind], priority: 0 });
    }
  }

  if (isEditorsPick(product.id)) {
    badges.push({
      kind: "editors-pick",
      label: BADGE_LABELS["editors-pick"],
      priority: 1,
    });
  }

  // Only what the catalog actually says: the owner's Trending Now and Latest Finds tabs.
  // No activity data exists, so no "popular" badge and no score-based trending.
  if (product.category_slug === "trending-now") {
    badges.push({ kind: "trending", label: BADGE_LABELS.trending, priority: 2 });
  }

  if (product.category_slug === "latest-finds") {
    badges.push({ kind: "new", label: BADGE_LABELS.new, priority: 4 });
  }

  if (hasExactPrice(product.price)) {
    if (product.price! <= 20) {
      badges.push({
        kind: "budget-pick",
        label: BADGE_LABELS["budget-pick"],
        priority: 5,
      });
    } else if (
      product.price! <= 45 &&
      breakdown.total >= 74 &&
      product.qc_link
    ) {
      badges.push({
        kind: "best-value",
        label: BADGE_LABELS["best-value"],
        priority: 5,
      });
    }
  }

  if (breakdown.total >= 84 && product.qc_link && product.image) {
    badges.push({
      kind: "top-quality",
      label: BADGE_LABELS["top-quality"],
      priority: 7,
    });
  }

  const seen = new Set<ProductBadgeKind>();
  return badges
    .sort((a, b) => a.priority - b.priority)
    .filter((badge) => {
      if (seen.has(badge.kind)) return false;
      seen.add(badge.kind);
      return true;
    })
    .slice(0, maxBadges);
}
