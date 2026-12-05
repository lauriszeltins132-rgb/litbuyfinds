import { NextResponse, type NextRequest } from "next/server";
import { getBrandBySlug } from "@/lib/brands";
import { resolveCategorySlug } from "@/lib/category-aliases";
import { getAllProducts } from "@/lib/products";
import { getProductBySlug, getProductSlug } from "@/lib/slugs";

// The root loading boundary streams these pages, so notFound() inside them arrives after a 200 status.
// Unknown slugs are caught here instead and rewritten to an unmatched path: the not-found page with a real 404.
// permanentRedirect() is streamed the same way, so product URLs with an outdated or wrong name get their 308 here.
export const config = {
  runtime: "nodejs",
  matcher: ["/find/:slug", "/brands/:slug", "/categories/:slug"],
};

export function isKnownSlug(pathname: string): boolean {
  const [, section, slug = ""] = pathname.split("/");
  if (section === "find") return Boolean(getProductBySlug(slug));
  if (section === "brands") return Boolean(getBrandBySlug(getAllProducts(), slug));
  if (section === "categories") return Boolean(resolveCategorySlug(slug));
  return true;
}

/** The canonical /find path when this product URL uses another slug for the same product, else null. */
export function canonicalProductPath(pathname: string): string | null {
  const [, section, slug = ""] = pathname.split("/");
  if (section !== "find") return null;
  const product = getProductBySlug(slug);
  if (!product) return null;
  const canonical = getProductSlug(product);
  return canonical === slug ? null : `/find/${canonical}`;
}

export function middleware(request: NextRequest) {
  const canonicalPath = canonicalProductPath(request.nextUrl.pathname);
  if (canonicalPath) {
    const url = request.nextUrl.clone();
    url.pathname = canonicalPath;
    return NextResponse.redirect(url, 308);
  }
  if (isKnownSlug(request.nextUrl.pathname)) return NextResponse.next();
  return NextResponse.rewrite(new URL("/__not-found", request.url));
}
