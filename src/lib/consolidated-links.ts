import consolidatedPageRedirects from "@/data/consolidated-page-redirects.json";

/** Internal paths that permanently redirect (see consolidated-page-redirects.json) → their target. */
const TARGET = new Map(consolidatedPageRedirects.map((entry) => [entry.source, entry.destination]));

/** The live path for an internal path: its redirect target when it permanently redirects. */
export function consolidatedPath(path: string): string {
  return TARGET.get(path) ?? path;
}

/**
 * Points links at redirected pages to the redirect target instead. Such a link is dropped when
 * its target is the current page or is already linked from the list. Other links are untouched.
 */
export function consolidateLinks<T extends { href: string }>(links: T[], currentPath?: string): T[] {
  const linked = new Set(links.map((link) => link.href));
  const out: T[] = [];
  for (const link of links) {
    const target = TARGET.get(link.href);
    if (!target) {
      out.push(link);
      continue;
    }
    if (target === currentPath || linked.has(target)) continue;
    linked.add(target);
    out.push({ ...link, href: target });
  }
  return out;
}
