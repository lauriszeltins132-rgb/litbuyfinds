import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/Breadcrumbs";
import ProductGrid from "@/components/ProductGrid";
import { CrawlPager } from "@/components/CrawlPager";
import { getResolvedCategorySeo, resolveCategorySlug } from "@/lib/category-aliases";
import { getCategories } from "@/lib/products";
import { buildPageMetadata } from "@/lib/seo";
import {
  crawlExtraPages,
  crawlPageCount,
  crawlPageItems,
  parseCrawlPage,
} from "@/lib/crawl-pagination";

type Props = { params: Promise<{ slug: string; page: string }> };

export const dynamicParams = false;

/** Canonical categories only: alias slugs canonicalize elsewhere and get no extra pages. */
function resolveCanonical(slug: string) {
  const resolved = resolveCategorySlug(slug);
  return resolved && resolved.slug === resolved.canonicalSlug ? resolved : null;
}

export async function generateStaticParams() {
  return getCategories()
    .filter((category) => category.group === "category")
    .flatMap((category) => {
      const resolved = resolveCanonical(category.slug);
      if (!resolved) return [];
      return crawlExtraPages(resolved.products.length).map((page) => ({
        slug: category.slug,
        page: String(page),
      }));
    });
}

function resolve(slug: string, rawPage: string) {
  const resolved = resolveCanonical(slug);
  if (!resolved) return null;
  const page = parseCrawlPage(rawPage, resolved.products.length);
  return page ? { resolved, page } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, page: rawPage } = await params;
  const data = resolve(slug, rawPage);
  if (!data) return {};
  const copy = getResolvedCategorySeo(data.resolved);
  const pages = crawlPageCount(data.resolved.products.length);
  return buildPageMetadata({
    title: `${copy.title} – Page ${data.page} of ${pages}`,
    description: `Page ${data.page} of ${pages}: ${copy.description}`,
    path: `/categories/${slug}/page/${data.page}`,
  });
}

export default async function CategoryListingPage({ params }: Props) {
  const { slug, page: rawPage } = await params;
  const data = resolve(slug, rawPage);
  if (!data) notFound();
  const { resolved, page } = data;
  const { products } = resolved;
  const basePath = `/categories/${slug}`;
  const pagePath = `${basePath}/page/${page}`;
  const pages = crawlPageCount(products.length);

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Categories", href: "/categories" },
          { label: resolved.name, href: basePath },
          { label: `Page ${page}` },
        ]}
        currentPath={pagePath}
      />
      <section className="px-4 pb-4 pt-4 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-2xl font-black sm:text-3xl">
            {resolved.name} finds – page {page} of {pages}
          </h1>
          <p className="mt-2 text-sm text-muted">
            All {products.length.toLocaleString("en-US")} {resolved.name} finds, in the same order as the{" "}
            <Link href={basePath} className="font-bold text-accent hover:underline">
              {resolved.name} page
            </Link>
            .
          </p>
        </div>
      </section>
      <section className="px-4 pb-6 sm:px-6">
        <div className="mx-auto max-w-7xl space-y-6">
          <ProductGrid products={crawlPageItems(products, page)} />
          <CrawlPager basePath={basePath} total={products.length} current={page} label={`${resolved.name} finds pages`} />
        </div>
      </section>
    </>
  );
}
