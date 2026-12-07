"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { BrandInfo } from "@/lib/brands";
import type { CategoryInfo, Product } from "@/lib/types";
import { buildPageHref } from "@/lib/catalog-url";
import { CATALOG_PAGE_SIZE } from "@/lib/catalog-page-size";
import { filterProducts } from "@/lib/filters";
import { productMatchesBrand } from "@/lib/brands";
import {
  mergeSpreadsheetMobileProducts,
  orderSpreadsheetMobileFirst,
} from "@/lib/spreadsheet-mobile-order";
import { POPULAR_SEARCHES } from "@/lib/constants";
import {
  getBrowseCatalogCache,
  loadBrowseCatalog,
  type BrowseCatalogPayload,
} from "@/lib/browse-catalog";
import {
  CATALOG_SEARCH_EVENT,
  type CatalogSearchDetail,
} from "@/lib/catalog-search-sync";
import {
  rememberCatalogScroll,
  scrollToCatalogResults,
  takeRememberedCatalogScroll,
} from "@/lib/scroll-to-catalog";
import { extractWeidianItemId } from "@/lib/weidian-link";
import { useWishlist } from "@/context/WishlistContext";
import ControlButton from "@/components/ui/ControlButton";
import Select from "@/components/ui/Select";
import TextInput from "@/components/ui/TextInput";
import FilterChips from "./FilterChips";
import Pagination from "./Pagination";
import ProductGrid from "./ProductGrid";
import ProductGridSkeleton from "./ProductGridSkeleton";
import SpreadsheetSheetView from "./SpreadsheetSheetView";

const PAGE_SIZE = CATALOG_PAGE_SIZE;

const SORT_OPTIONS = [
  { value: "featured", label: "Featured order" },
  { value: "popular", label: "Top picks" },
  { value: "newest", label: "Newest" },
  { value: "qc", label: "QC linked first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name A–Z" },
];

type CatalogPanelProps = {
  products?: Product[];
  categories?: CategoryInfo[];
  brands?: BrandInfo[];
  basePath?: string;
  /** Fetch the full browse catalog client-side (homepage performance). */
  catalogSource?: string;
  /**
   * Keep category chips on `basePath` (`?category=`) instead of navigating
   * to category pages. Default preserves homepage and category-page behavior.
   */
  inlineCategories?: boolean;
  /** Show a Cards | Sheet toggle (spreadsheet hub only). Cards stays the default. */
  enableSheetView?: boolean;
  /** On mobile, put every filter in one Filter & Sort bottom sheet (always on with the sheet view). */
  compactMobileFilters?: boolean;
};

type CatalogView = "cards" | "sheet";
const VIEW_STORAGE_KEY = "litbuy-spreadsheet-view";

/** Remembered per device; not in the URL, so URLs and canonicals never change. */
function useCatalogView(enabled: boolean) {
  const [view, setViewState] = useState<CatalogView>("cards");
  useEffect(() => {
    if (!enabled) return;
    try {
      if (localStorage.getItem(VIEW_STORAGE_KEY) === "sheet") setViewState("sheet");
    } catch {
      // storage unavailable: stay on cards
    }
  }, [enabled]);
  const setView = useCallback((next: CatalogView) => {
    setViewState(next);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);
  return [enabled ? view : "cards", setView] as const;
}

function ViewToggle({
  view,
  onChange,
}: {
  view: CatalogView;
  onChange: (view: CatalogView) => void;
}) {
  const options: { value: CatalogView; label: string; icon: React.ReactNode }[] = [
    {
      value: "cards",
      label: "Cards",
      icon: (
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
          <rect x="1" y="1" width="5" height="5" rx="1.2" fill="currentColor" />
          <rect x="8" y="1" width="5" height="5" rx="1.2" fill="currentColor" />
          <rect x="1" y="8" width="5" height="5" rx="1.2" fill="currentColor" />
          <rect x="8" y="8" width="5" height="5" rx="1.2" fill="currentColor" />
        </svg>
      ),
    },
    {
      value: "sheet",
      label: "Sheet",
      icon: (
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
          <rect x="1" y="1.5" width="12" height="2.2" rx="0.8" fill="currentColor" />
          <rect x="1" y="5.9" width="12" height="2.2" rx="0.8" fill="currentColor" />
          <rect x="1" y="10.3" width="12" height="2.2" rx="0.8" fill="currentColor" />
        </svg>
      ),
    },
  ];
  return (
    <div
      role="group"
      aria-label="Catalog view"
      className="inline-flex shrink-0 rounded-full border border-border bg-surface p-0.5"
    >
      {options.map((option) => {
        const active = view === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition ${
              active
                ? "bg-foreground text-background shadow-sm"
                : "text-muted hover:text-foreground"
            }`}
          >
            {option.icon}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function currentParams(searchParams: URLSearchParams) {
  const record: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    record[key] = value;
  });
  return record;
}

function buildUrl(
  basePath: string,
  params: Record<string, string>,
  updates: Record<string, string>
) {
  const next = new URLSearchParams(params);
  for (const [key, value] of Object.entries(updates)) {
    if (!value) next.delete(key);
    else next.set(key, value);
  }
  next.delete("page");
  const query = next.toString();
  return query ? `${basePath}?${query}` : basePath;
}

function SearchIcon() {
  return (
    <svg
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
      />
    </svg>
  );
}

export default function CatalogPanel({
  products: productsProp = [],
  categories: categoriesProp = [],
  brands: brandsProp = [],
  basePath = "/",
  catalogSource,
  inlineCategories = false,
  enableSheetView = false,
  compactMobileFilters: compactMobileFiltersProp = false,
}: CatalogPanelProps) {
  // The homepage (frozen) keeps the previous chip counts, counter and scroll behaviour.
  const isHomepage = basePath === "/";
  const [view, setView] = useCatalogView(enableSheetView);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const params = currentParams(searchParams);
  const { wishlist } = useWishlist();
  const [catalogData, setCatalogData] = useState<BrowseCatalogPayload | null>(
    catalogSource ? getBrowseCatalogCache() : null
  );
  const [catalogLoading, setCatalogLoading] = useState(
    Boolean(catalogSource && !getBrowseCatalogCache())
  );

  const products = useMemo(() => {
    const loaded = catalogSource
      ? (catalogData?.products ?? [])
      : productsProp;
    if (basePath !== "/litbuy-spreadsheet") return loaded;
    return mergeSpreadsheetMobileProducts(loaded);
  }, [basePath, catalogSource, catalogData?.products, productsProp]);
  const categories = catalogSource
    ? (catalogData?.categories ?? [])
    : categoriesProp;
  const brands = catalogSource ? (catalogData?.brands ?? []) : brandsProp;

  const searchFromUrl = searchParams.get("q") ?? "";
  const brandFromUrl = searchParams.get("brand") ?? "";
  const categoryFromUrl = inlineCategories
    ? (searchParams.get("category") ?? "")
    : "";
  const minPrice = searchParams.get("min") ?? "";
  const maxPrice = searchParams.get("max") ?? "";
  const sort = searchParams.get("sort") ?? "featured";
  const qcOnly = searchParams.get("qc") === "1";
  const savedOnly = searchParams.get("saved") === "1";
  const urlPage = Math.max(
    1,
    parseInt(searchParams.get("page") ?? "1", 10) || 1
  );

  /** Local filter mirrors URL, but can apply immediately before router catches up. */
  const [search, setSearch] = useState(searchFromUrl);
  const [brand, setBrand] = useState(brandFromUrl);
  const [category, setCategory] = useState(categoryFromUrl);

  const filterKey = `${search}|${category}|${brand}|${minPrice}|${maxPrice}|${sort}|${qcOnly}|${savedOnly}`;
  const [page, setPage] = useState(urlPage);
  const prevFilterKeyRef = useRef(filterKey);
  const prevPageRef = useRef(page);
  /** Bumps after user-driven filter changes so we scroll once results re-render. */
  const [scrollRequestId, setScrollRequestId] = useState(0);
  const pendingScrollRef = useRef(false);

  const [query, setQuery] = useState(search);
  const [minInput, setMinInput] = useState(minPrice);
  const [maxInput, setMaxInput] = useState(maxPrice);
  const [filtersOpen, setFiltersOpen] = useState(false);
  /** On mobile all filters live in one Filter & Sort bottom sheet. */
  const compactMobileFilters = enableSheetView || compactMobileFiltersProp;
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    if (!sheetOpen) return;
    const close = (event: KeyboardEvent) => event.key === "Escape" && setSheetOpen(false);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", close);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", close);
    };
  }, [sheetOpen]);

  function requestScrollToResults() {
    pendingScrollRef.current = true;
    setScrollRequestId((id) => id + 1);
  }

  useEffect(() => {
    setSearch(searchFromUrl);
    setQuery(searchFromUrl);
  }, [searchFromUrl]);

  useEffect(() => {
    setBrand(brandFromUrl);
  }, [brandFromUrl]);

  useEffect(() => {
    if (!inlineCategories) return;
    setCategory(categoryFromUrl);
  }, [inlineCategories, categoryFromUrl]);

  useEffect(() => {
    function onExternalSearch(event: Event) {
      const detail = (event as CustomEvent<CatalogSearchDetail>).detail ?? {};
      const nextQ = detail.q?.trim() ?? "";
      const nextBrand = detail.brand?.trim() ?? "";
      setSearch(nextQ);
      setQuery(nextQ);
      setBrand(nextBrand);
      setPage(1);
      if (detail.scrollToResults !== false) {
        requestScrollToResults();
      }
    }

    window.addEventListener(CATALOG_SEARCH_EVENT, onExternalSearch);
    return () => {
      window.removeEventListener(CATALOG_SEARCH_EVENT, onExternalSearch);
    };
  }, []);

  // Landed on catalog with ?q= / ?brand= (e.g. header search from another page).
  /** Scroll position saved when a product was opened from this exact URL. */
  const restoreScrollRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!isHomepage) {
      const remembered = takeRememberedCatalogScroll();
      if (remembered !== null) {
        restoreScrollRef.current = remembered;
        return;
      }
    }
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("q") || sp.get("brand")) {
      requestScrollToResults();
    }
    // Mount-only: scroll when opening a filtered catalog URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!catalogSource) return;
    if (getBrowseCatalogCache()) {
      setCatalogData(getBrowseCatalogCache());
      setCatalogLoading(false);
      return;
    }

    let cancelled = false;
    loadBrowseCatalog(catalogSource)
      .then((payload) => {
        if (cancelled) return;
        setCatalogData(payload);
        setCatalogLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setCatalogLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [catalogSource]);

  useEffect(() => {
    if (prevFilterKeyRef.current !== filterKey) {
      prevFilterKeyRef.current = filterKey;
      setPage(1);
    }
  }, [filterKey]);

  useEffect(() => {
    const onPopState = () => {
      const nextPage = Math.max(
        1,
        parseInt(new URLSearchParams(window.location.search).get("page") ?? "1", 10) ||
          1
      );
      setPage(nextPage);
      scrollToCatalogResults();
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const savedIds = useMemo(() => new Set(wishlist), [wishlist]);

  const filtered = useMemo(() => {
    const result = filterProducts(products, {
      search,
      category,
      brand,
      minPrice,
      maxPrice,
      sort,
      qcOnly,
      savedOnly,
      savedIds,
    });
    if (basePath !== "/litbuy-spreadsheet" || sort !== "featured") return result;
    return orderSpreadsheetMobileFirst(result);
  }, [
    products,
    search,
    category,
    brand,
    minPrice,
    maxPrice,
    sort,
    qcOnly,
    savedOnly,
    savedIds,
    basePath,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = useMemo(
    () =>
      filtered.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
      ),
    [filtered, currentPage]
  );

  // Scroll only after filtered results are ready (not during skeleton/pending).
  useEffect(() => {
    if (!pendingScrollRef.current) return;
    if (scrollRequestId === 0) return;
    if (catalogLoading || isPending) return;
    pendingScrollRef.current = false;
    scrollToCatalogResults();
  }, [scrollRequestId, catalogLoading, isPending, filterKey, paginated]);

  useEffect(() => {
    const top = restoreScrollRef.current;
    if (top === null || catalogLoading || isPending || paginated.length === 0) return;
    restoreScrollRef.current = null;
    const restore = () => window.scrollTo({ top, behavior: "instant" });
    requestAnimationFrame(restore);
    // The router may still scroll after its own transition; repeat once.
    window.setTimeout(restore, 150);
  }, [catalogLoading, isPending, paginated]);

  function goToPage(nextPage: number) {
    const clamped = Math.max(1, Math.min(nextPage, totalPages));
    if (clamped === currentPage) return;

    setPage(clamped);
    prevPageRef.current = clamped;

    const nextUrl = buildPageHref(basePath, params, clamped);
    window.history.pushState({ catalogPage: clamped }, "", nextUrl);
    scrollToCatalogResults();
  }

  useEffect(() => {
    prevPageRef.current = currentPage;
  }, [currentPage]);

  function navigate(url: string) {
    const next = new URL(url, "https://litbuyfinds.local");
    const nextQ = next.searchParams.get("q") ?? "";
    const nextBrand = next.searchParams.get("brand") ?? "";
    const nextCategory = inlineCategories
      ? (next.searchParams.get("category") ?? "")
      : "";
    const staysOnCatalog =
      next.pathname === basePath ||
      (basePath === "/" && (next.pathname === "/" || next.pathname === ""));

    setSearch(nextQ);
    setQuery(nextQ);
    setBrand(nextBrand);
    if (inlineCategories) setCategory(nextCategory);
    setPage(1);
    if (staysOnCatalog) {
      requestScrollToResults();
    }
    startTransition(() => {
      router.push(url, { scroll: false });
    });
  }

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    // Text replaces brand filter so results aren't AND-narrowed to empty.
    // A pasted item link also drops every other filter that could hide that item.
    const isItemLink = Boolean(extractWeidianItemId(query));
    const clear: Record<string, string> = isItemLink
      ? { category: "", min: "", max: "", qc: "", saved: "" }
      : {};
    if (isItemLink) {
      setMinInput("");
      setMaxInput("");
    }
    navigate(buildUrl(basePath, params, { q: query.trim(), brand: "", ...clear }));
  }

  function applyPrice() {
    navigate(
      buildUrl(basePath, params, {
        min: minInput.trim(),
        max: maxInput.trim(),
      })
    );
  }

  function toggleParam(key: string, active: boolean) {
    navigate(buildUrl(basePath, params, { [key]: active ? "" : "1" }));
  }

  const topBrands = brands.slice(0, 18);

  /**
   * What each chip would show after a tap, given the other active filters. Brand chips clear the
   * search, so their counts ignore it. Category chips that open another category page keep the
   * page totals (that page starts unfiltered). null = no filter narrows them, keep the totals.
   */
  const brandFacetCounts = useMemo(() => {
    const narrowed = (inlineCategories && category) || minPrice || maxPrice || qcOnly || savedOnly;
    if (isHomepage || !narrowed) return null;
    const base = filterProducts(products, {
      search: "",
      category: inlineCategories ? category : "",
      brand: "",
      minPrice,
      maxPrice,
      sort: "featured",
      qcOnly,
      savedOnly,
      savedIds,
    });
    return new Map(
      topBrands.map((item) => [
        item.slug,
        base.filter((product) => productMatchesBrand(product, item.slug)).length,
      ])
    );
  }, [isHomepage, inlineCategories, category, minPrice, maxPrice, qcOnly, savedOnly, savedIds, products, topBrands]);

  const categoryFacetCounts = useMemo(() => {
    const narrowed = search || brand || minPrice || maxPrice || qcOnly || savedOnly;
    if (isHomepage || !inlineCategories || !narrowed) return null;
    const base = filterProducts(products, {
      search,
      category: "",
      brand,
      minPrice,
      maxPrice,
      sort: "featured",
      qcOnly,
      savedOnly,
      savedIds,
    });
    const counts = new Map<string, number>();
    for (const product of base) {
      counts.set(product.category_slug, (counts.get(product.category_slug) ?? 0) + 1);
    }
    return counts;
  }, [isHomepage, inlineCategories, search, brand, minPrice, maxPrice, qcOnly, savedOnly, savedIds, products]);
  const onCategoryPage =
    pathname.startsWith("/category/") || pathname.startsWith("/categories/");
  const onFeaturedPage = pathname === "/trending" || pathname === "/latest";

  const activeFilterCount = [
    inlineCategories && category,
    brand,
    minPrice || maxPrice,
    qcOnly,
    savedOnly,
    sort !== "featured",
  ].filter(Boolean).length;

  const chipFilters = (
    <>
      <FilterChips
        title="Categories"
        allHref={
          inlineCategories
            ? buildUrl(basePath, params, { category: "" })
            : isHomepage
              ? "/"
              : "/categories"
        }
        allActive={
          inlineCategories
            ? !category
            : pathname === "/" && !onCategoryPage && !onFeaturedPage
        }
        onNavigate={navigate}
        separateGroups={!isHomepage}
        items={categories.map((item) => ({
          label: item.name,
          count: categoryFacetCounts ? (categoryFacetCounts.get(item.slug) ?? 0) : item.count,
          group: item.group,
          href: inlineCategories
            ? buildUrl(basePath, params, { category: item.slug })
            : item.href,
          active: inlineCategories
            ? category === item.slug
            : pathname === item.href,
        }))}
      />

      <FilterChips
        title="Brands"
        allHref={buildUrl(basePath, params, { brand: "", q: search })}
        allActive={!brand}
        onNavigate={navigate}
        items={topBrands.map((item) => ({
          label: item.name,
          count: brandFacetCounts ? (brandFacetCounts.get(item.slug) ?? 0) : item.count,
          href: buildUrl(basePath, params, { brand: item.slug, q: "" }),
          active: brand === item.slug,
        }))}
      />
    </>
  );

  const renderFilterControls = (idPrefix = "") => (
    <>
      <Select
        id={`${idPrefix}sort`}
        label="Sort items"
        value={sort}
        onChange={(value) =>
          navigate(buildUrl(basePath, params, { sort: value }))
        }
        options={SORT_OPTIONS}
        fullWidth
      />

      <TextInput
        id={`${idPrefix}min-price`}
        label="Min price (USD)"
        type="number"
        min={0}
        value={minInput}
        onChange={setMinInput}
        placeholder="0"
      />

      <TextInput
        id={`${idPrefix}max-price`}
        label="Max price (USD)"
        type="number"
        min={0}
        value={maxInput}
        onChange={setMaxInput}
        placeholder="500"
      />

      <ControlButton
        variant="primary"
        onClick={applyPrice}
        className="w-full lg:mb-0.5 lg:w-auto"
      >
        Apply price
      </ControlButton>
    </>
  );

  const sheetToggleClass = (active: boolean) =>
    `min-h-11 rounded-full border px-4 text-sm font-bold transition ${
      active ? "border-accent bg-accent/12 text-accent" : "border-border text-muted"
    }`;

  const filterSheet =
    compactMobileFilters && sheetOpen
      ? createPortal(
          <div className="fixed inset-0 z-[140] sm:hidden" role="dialog" aria-modal="true" aria-label="Filter and sort">
            <button
              type="button"
              aria-label="Close filters"
              onClick={() => setSheetOpen(false)}
              className="absolute inset-0 bg-black/40"
            />
            <div className="absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-[28px] border-t border-border-strong bg-panel shadow-[0_-12px_32px_rgba(26,25,22,0.18)]">
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <p className="text-base font-black text-foreground">Filter &amp; Sort</p>
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  aria-label="Close filters"
                  className="flex h-11 w-11 items-center justify-center rounded-full text-xl text-muted"
                >
                  ×
                </button>
              </div>
              <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 py-5">
                <div className="grid grid-cols-1 gap-4">{renderFilterControls("sheet-")}</div>
                {chipFilters}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    aria-pressed={qcOnly}
                    onClick={() => toggleParam("qc", qcOnly)}
                    className={sheetToggleClass(qcOnly)}
                  >
                    QC linked only
                  </button>
                  <button
                    type="button"
                    aria-pressed={savedOnly}
                    onClick={() => toggleParam("saved", savedOnly)}
                    className={sheetToggleClass(savedOnly)}
                  >
                    Saved only
                  </button>
                </div>
              </div>
              <div className="border-t border-border px-5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pt-3">
                <ControlButton variant="primary" onClick={() => setSheetOpen(false)} className="w-full">
                  Show {filtered.length.toLocaleString()} results
                </ControlButton>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <section className="px-4 pb-16 sm:px-6">
      <div className="panel-shell mx-auto max-w-7xl rounded-[32px] border border-border-strong bg-panel p-5 sm:p-7">
        <form onSubmit={handleSearch} className="mb-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <TextInput
              id="catalog-search"
              label="Search finds"
              value={query}
              onChange={setQuery}
              placeholder="Search by item name, brand, or category"
              type="search"
              icon={<SearchIcon />}
            />
            <ControlButton
              type="submit"
              variant="primary"
              className="w-full sm:mb-0.5 sm:w-auto sm:min-w-[7.5rem]"
            >
              Search
            </ControlButton>
          </div>
        </form>

        {compactMobileFilters ? (
          <div className="mb-4 sm:hidden">
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={sheetOpen}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-border-strong bg-surface px-4 text-sm font-bold text-foreground"
            >
              Filter &amp; Sort
              {activeFilterCount > 0 ? (
                <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-black text-background">
                  {activeFilterCount}
                </span>
              ) : null}
            </button>
          </div>
        ) : null}
        {filterSheet}

        <div className={`mb-4 flex-wrap gap-2 ${compactMobileFilters ? "hidden sm:flex" : "flex"}`}>
          <button
            type="button"
            onClick={() => toggleParam("qc", qcOnly)}
            className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
              qcOnly
                ? "border-accent bg-accent/12 text-accent"
                : "border-border text-muted hover:border-accent/40"
            }`}
          >
            QC linked
          </button>
          <button
            type="button"
            onClick={() => toggleParam("saved", savedOnly)}
            className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
              savedOnly
                ? "border-accent bg-accent/12 text-accent"
                : "border-border text-muted hover:border-accent/40"
            }`}
          >
            Saved only
          </button>
          <button
            type="button"
            onClick={() => setFiltersOpen((value) => !value)}
            className="rounded-full border border-border px-3 py-1.5 text-xs font-bold text-muted sm:hidden"
          >
            {filtersOpen ? "Hide filters" : "More filters"}
          </button>
        </div>

        <div
          className={`space-y-6 border-b border-border pb-6 ${compactMobileFilters ? "hidden sm:block" : ""}`}
        >
          {chipFilters}
        </div>

        <div
          className={`mt-6 grid grid-cols-1 gap-4 border-b border-border pb-6 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end ${
            filtersOpen && !compactMobileFilters ? "" : "hidden sm:grid"
          }`}
        >
          {renderFilterControls()}
        </div>

        <div className="mt-6 flex items-center justify-between gap-4">
          {isHomepage ? (
            <p className="text-sm text-muted">
              Showing{" "}
              <span className="font-semibold text-foreground">
                {paginated.length.toLocaleString()}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-foreground">
                {filtered.length.toLocaleString()}
              </span>{" "}
              finds
            </p>
          ) : (
            <p className="text-sm text-muted" aria-live="polite">
              {filtered.length > 0 ? (
                <>
                  Showing{" "}
                  <span className="font-semibold text-foreground">
                    {((currentPage - 1) * PAGE_SIZE + 1).toLocaleString()}–
                    {((currentPage - 1) * PAGE_SIZE + paginated.length).toLocaleString()}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-foreground">
                    {filtered.length.toLocaleString()}
                  </span>{" "}
                  finds
                  {totalPages > 1 ? ` · Page ${currentPage} of ${totalPages}` : null}
                </>
              ) : (
                "No finds match these filters"
              )}
              {activeFilterCount > 0 || search ? (
                <>
                  {" · "}
                  <button
                    type="button"
                    onClick={() => {
                      setMinInput("");
                      setMaxInput("");
                      navigate(basePath);
                    }}
                    className="font-bold text-accent hover:underline"
                  >
                    Clear filters
                  </button>
                </>
              ) : null}
            </p>
          )}
          {enableSheetView ? (
            <ViewToggle view={view} onChange={setView} />
          ) : null}
        </div>

        <div
          id="catalog-product-grid"
          className="catalog-product-grid mt-6 scroll-mt-24"
          onClickCapture={(event) => {
            if (isHomepage) return;
            if ((event.target as HTMLElement).closest('a[href^="/find/"]')) rememberCatalogScroll();
          }}
        >
          {catalogLoading ? (
            <ProductGridSkeleton count={8} />
          ) : isPending ? (
            <ProductGridSkeleton count={8} />
          ) : paginated.length > 0 ? (
            view === "sheet" ? (
              <SpreadsheetSheetView products={paginated} />
            ) : (
              <ProductGrid products={paginated} instant priorityCount={4} />
            )
          ) : (
            <div className="rounded-2xl border border-border bg-surface/30 px-6 py-10 text-center">
              {extractWeidianItemId(search) ? (
                <>
                  <p className="text-base font-bold text-foreground">We don&apos;t list this item yet</p>
                  <p className="mt-2 text-sm text-muted">
                    This Weidian item isn&apos;t in the LitBuy Finds catalog. Try searching by brand or item name.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-base font-bold text-foreground">No finds matched</p>
                  <p className="mt-2 text-sm text-muted">
                    Try a broader search, clear filters, or browse popular picks.
                  </p>
                </>
              )}
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {POPULAR_SEARCHES.slice(0, 6).map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() =>
                      navigate(buildUrl(basePath, params, { q: term, brand: "" }))
                    }
                    className="rounded-full border border-border px-3 py-1.5 text-xs font-bold text-foreground/80 hover:border-accent/40 hover:text-accent"
                  >
                    {term}
                  </button>
                ))}
                <Link
                  href="/trending"
                  className="rounded-full border border-border px-3 py-1.5 text-xs font-bold text-accent hover:underline"
                >
                  Trending finds
                </Link>
                <Link
                  href="/wishlist"
                  className="rounded-full border border-border px-3 py-1.5 text-xs font-bold text-foreground/80 hover:border-accent/40"
                >
                  Saved items
                </Link>
              </div>
            </div>
          )}
        </div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={goToPage}
          prevHref={
            currentPage > 1
              ? buildPageHref(basePath, params, currentPage - 1)
              : undefined
          }
          nextHref={
            currentPage < totalPages
              ? buildPageHref(basePath, params, currentPage + 1)
              : undefined
          }
        />
      </div>
    </section>
  );
}
