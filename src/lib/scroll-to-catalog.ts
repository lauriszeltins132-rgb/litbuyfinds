/** Scroll to the browse-all-finds grid (homepage catalog). */
export function scrollToCatalogResults(behavior: ScrollBehavior = "smooth") {
  const run = () => {
    const target =
      document.getElementById("catalog-product-grid") ??
      document.getElementById("browse");
    if (!target) return false;
    target.scrollIntoView({ behavior, block: "start" });
    return true;
  };

  // Wait for React commit/paint; retry briefly if the grid isn't mounted yet.
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (run()) return;
      window.setTimeout(() => {
        run();
      }, 50);
    });
  });
}

const SCROLL_STATE_KEY = "litbuyfindsCatalogScroll";

/**
 * Remember where the visitor was before opening a product. Stored on this history entry, so only
 * Back (or the in-page "Go back") brings it back; a fresh visit to the same URL starts at the top.
 */
export function rememberCatalogScroll() {
  try {
    window.history.replaceState(
      { ...(window.history.state ?? {}), [SCROLL_STATE_KEY]: Math.round(window.scrollY) },
      ""
    );
  } catch {
    // history unavailable: Back simply starts at the top
  }
}

/** The position remembered on the current history entry, if any. */
export function takeRememberedCatalogScroll(): number | null {
  const top = (window.history.state as Record<string, unknown> | null)?.[SCROLL_STATE_KEY];
  return typeof top === "number" && top > 0 ? top : null;
}
