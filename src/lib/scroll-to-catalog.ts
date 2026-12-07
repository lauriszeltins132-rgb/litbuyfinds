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

/** The opened product link and where it sat on screen, so Back can put it in the same place. */
export type RememberedCatalogScroll = { href: string; top: number; y: number };

/**
 * Remember where the visitor was before opening a product. Stored on this history entry, so only
 * Back (or the in-page "Go back") brings it back; a fresh visit to the same URL starts at the top.
 */
export function rememberCatalogScroll(link: HTMLAnchorElement) {
  try {
    const saved: RememberedCatalogScroll = {
      href: link.getAttribute("href") ?? "",
      top: Math.round(link.getBoundingClientRect().top),
      y: Math.round(window.scrollY),
    };
    window.history.replaceState({ ...(window.history.state ?? {}), [SCROLL_STATE_KEY]: saved }, "");
  } catch {
    // history unavailable: Back simply starts at the top
  }
}

/** The position remembered on the current history entry, if any. */
export function takeRememberedCatalogScroll(): RememberedCatalogScroll | null {
  const saved = (window.history.state as Record<string, unknown> | null)?.[SCROLL_STATE_KEY];
  if (!saved || typeof saved !== "object") return null;
  const { href, top, y } = saved as Partial<RememberedCatalogScroll>;
  return typeof href === "string" && typeof top === "number" && typeof y === "number" && y > 0
    ? { href, top, y }
    : null;
}

/**
 * Put the opened product back where it was on screen. Rails above the grid can finish loading
 * after Back and push it down, so keep correcting on layout changes for 2 s or until the user
 * scrolls.
 */
export function restoreCatalogScroll(saved: RememberedCatalogScroll) {
  let stopped = false;
  const apply = () => {
    if (stopped) return;
    const link = document
      .getElementById("catalog-product-grid")
      ?.querySelector(`a[href="${CSS.escape(saved.href)}"]`);
    const top = link ? link.getBoundingClientRect().top + window.scrollY - saved.top : saved.y;
    window.scrollTo({ top, behavior: "instant" });
  };
  const userEvents = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
  const observer = new ResizeObserver(apply);
  const stop = () => {
    stopped = true;
    observer.disconnect();
    for (const name of userEvents) window.removeEventListener(name, stop);
  };
  apply();
  observer.observe(document.body);
  for (const name of userEvents) window.addEventListener(name, stop, { passive: true });
  // The router may still scroll after its own transition.
  window.setTimeout(apply, 150);
  window.setTimeout(stop, 2000);
}
