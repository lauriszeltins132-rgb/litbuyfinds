"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { Product } from "@/lib/types";
import { buildAgentProductUrl } from "@/lib/agents";
import { getCardDisplayProps } from "@/lib/card-props";
import { formatProductPrice, getPriceStatus } from "@/lib/pricing";
import { getDisplayProductName } from "@/lib/product-validation";
import { getProductImageAlt } from "@/lib/product-details";
import { getProductHref } from "@/lib/product-href";
import { safeHref } from "@/lib/security/url-policy";
import { trackProductContext } from "@/lib/analytics-events";
import { EMPTY_IMAGE_FALLBACKS } from "@/hooks/useProductImageLoader";
import { usePreferences } from "@/context/PreferencesContext";
import ProductCardImage from "./ProductCardImage";

const LOCATION = "spreadsheet_sheet";

type Row = {
  product: Product;
  name: string;
  href: string;
  alt: string;
  price: string;
  priceExact: boolean;
  category: string;
  qcHref: string;
  buyUrl: string | null;
  cardProps: ReturnType<typeof getCardDisplayProps>;
};

function useRows(products: Product[]): Row[] {
  const { currency } = usePreferences();
  return useMemo(
    () =>
      products.map((product) => ({
        product,
        name: getDisplayProductName(product),
        href: getProductHref(product),
        alt: getProductImageAlt(product),
        price: formatProductPrice(product.price, currency),
        priceExact: getPriceStatus(product.price) === "exact",
        category: product.category,
        qcHref: safeHref(product.qc_link, "qc"),
        // Same builder as the cards; LitBuy links keep the SMKS invite.
        buyUrl: buildAgentProductUrl(product, "litbuy"),
        cardProps: getCardDisplayProps(product.id),
      })),
    [products, currency]
  );
}

function Thumb({ row, size }: { row: Row; size: "sm" | "md" }) {
  const box = size === "sm" ? "h-12 w-12" : "h-14 w-14";
  return (
    <Link
      href={row.href}
      tabIndex={-1}
      aria-hidden
      className={`product-image-shell relative block ${box} shrink-0 overflow-hidden rounded-xl border border-border bg-white`}
    >
      <ProductCardImage
        src={row.product.image}
        preferredSrc={row.cardProps?.displaySrc}
        fallbacks={row.cardProps?.fallbacks ?? EMPTY_IMAGE_FALLBACKS}
        fillClass={row.cardProps?.fillClass}
        alt={row.alt}
        productHref={row.href}
      />
    </Link>
  );
}

function QcCell({ row }: { row: Row }) {
  if (!row.qcHref) {
    return <span className="text-xs text-muted">No QC</span>;
  }
  return (
    <a
      href={row.qcHref}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackProductContext("qc_click", row.product, LOCATION)}
      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-bold text-accent hover:underline"
    >
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
        <path d="M1.5 5.2l2.2 2.2L8.5 2.6" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      QC photos
    </a>
  );
}

function BuyCell({ row, full = false }: { row: Row; full?: boolean }) {
  if (!row.buyUrl) {
    return (
      <Link href={row.href} className="text-xs font-bold text-muted hover:text-foreground">
        View
      </Link>
    );
  }
  return (
    <a
      href={row.buyUrl}
      target="_blank"
      rel="noopener noreferrer sponsored"
      onClick={() => trackProductContext("buy_click", row.product, LOCATION)}
      className={`inline-flex items-center justify-center rounded-full bg-accent text-center font-black text-background transition hover:bg-accent-hover ${
        full
          ? "min-h-[40px] w-full rounded-2xl px-2 py-1.5 text-[11px] leading-[1.15]"
          : "h-9 whitespace-nowrap px-4 text-xs"
      }`}
    >
      Buy on LitBuy
    </a>
  );
}

/**
 * Spreadsheet-style rows for the products the catalog is already showing
 * (same filters, order and page as the Cards view).
 */
export default function SpreadsheetSheetView({ products }: { products: Product[] }) {
  const rows = useRows(products);

  return (
    <div className="spreadsheet-sheet">
      {/* Desktop / tablet: a real table */}
      <div className="hidden overflow-hidden rounded-2xl border border-border bg-white sm:block">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">LitBuy spreadsheet finds</caption>
          <thead className="bg-surface text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
            <tr>
              <th scope="col" className="w-[72px] px-4 py-3">Image</th>
              <th scope="col" className="px-3 py-3">Product</th>
              <th scope="col" className="w-[104px] px-3 py-3 text-right">Price</th>
              <th scope="col" className="w-[170px] px-3 py-3">Category</th>
              <th scope="col" className="w-[118px] px-3 py-3">QC</th>
              <th scope="col" className="w-[140px] px-4 py-3 text-right">
                <span className="sr-only">Buy</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {rows.map((row) => (
              <tr key={row.product.id} className="transition-colors hover:bg-panel-hover">
                <td className="px-4 py-2.5">
                  <Thumb row={row} size="sm" />
                </td>
                <td className="px-3 py-2.5">
                  <Link href={row.href} className="line-clamp-2 font-bold leading-snug text-foreground hover:text-accent">
                    {row.name}
                  </Link>
                </td>
                <td
                  className={`px-3 py-2.5 text-right font-black tabular-nums ${
                    row.priceExact ? "text-accent" : "text-xs font-semibold text-muted"
                  }`}
                >
                  {row.price}
                </td>
                <td className="px-3 py-2.5 text-xs text-muted">{row.category}</td>
                <td className="px-3 py-2.5">
                  <QcCell row={row} />
                </td>
                <td className="px-4 py-2.5 text-right">
                  <BuyCell row={row} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: compact rows, same columns */}
      <ul className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border bg-white sm:hidden">
        {rows.map((row) => (
          <li key={row.product.id} className="flex items-center gap-3 px-3 py-2.5">
            <Thumb row={row} size="md" />
            <div className="min-w-0 flex-1">
              <Link href={row.href} className="line-clamp-2 text-[13px] font-bold leading-snug text-foreground">
                {row.name}
              </Link>
              <p className="mt-0.5 truncate text-[11px] text-muted">{row.category}</p>
              <div className="mt-1 flex items-center gap-2">
                <span
                  className={`text-sm font-black tabular-nums ${
                    row.priceExact ? "text-accent" : "text-xs font-semibold text-muted"
                  }`}
                >
                  {row.price}
                </span>
                <QcCell row={row} />
              </div>
            </div>
            <div className="w-[76px] shrink-0 text-right">
              <BuyCell row={row} full />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
