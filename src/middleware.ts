import { NextResponse, type NextRequest } from "next/server";
import { getBrandBySlug } from "@/lib/brands";
import { resolveCategorySlug } from "@/lib/category-aliases";
import { getAllProducts } from "@/lib/products";
import { getProductBySlug } from "@/lib/slugs";

// The root loading boundary streams these pages, so notFound() inside them arrives after a 200 status.
// Unknown slugs are caught here instead and rewritten to an unmatched path: the not-found page with a real 404.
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

export function middleware(request: NextRequest) {
  if (isKnownSlug(request.nextUrl.pathname)) return NextResponse.next();
  return NextResponse.rewrite(new URL("/__not-found", request.url));
}
