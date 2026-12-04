import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/Breadcrumbs";
import ProductGrid from "@/components/ProductGrid";
import { CrawlPager } from "@/components/CrawlPager";
import { getBrandBySlug, getBrandsFromProducts, getProductsByBrandSlug } from "@/lib/brands";
import { getAllProducts } from "@/lib/products";
import { getBrandSeo } from "@/lib/seo-content";
import { buildPageMetadata } from "@/lib/seo";
import {
  crawlExtraPages,
  crawlPageCount,
  crawlPageItems,
  parseCrawlPage,
} from "@/lib/crawl-pagination";

type Props = { params: Promise<{ slug: string; page: string }> };

export const dynamicParams = false;

export async function generateStaticParams() {
  const all = getAllProducts();
  return getBrandsFromProducts(all).flatMap((brand) =>
    crawlExtraPages(getProductsByBrandSlug(all, brand.slug).length).map((page) => ({
      slug: brand.slug,
      page: String(page),
    }))
  );
}

function resolve(slug: string, rawPage: string) {
  const all = getAllProducts();
  const brand = getBrandBySlug(all, slug);
  if (!brand) return null;
  const products = getProductsByBrandSlug(all, slug);
  const page = parseCrawlPage(rawPage, products.length);
  return page ? { brand, products, page } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, page: rawPage } = await params;
  const data = resolve(slug, rawPage);
  if (!data) return {};
  const copy = getBrandSeo(slug, data.brand.name, data.brand.count);
  const pages = crawlPageCount(data.products.length);
  return buildPageMetadata({
    title: `${copy.title} – Page ${data.page} of ${pages}`,
    description: `Page ${data.page} of ${pages}: ${copy.description}`,
    path: `/brands/${slug}/page/${data.page}`,
  });
}

export default async function BrandListingPage({ params }: Props) {
  const { slug, page: rawPage } = await params;
  const data = resolve(slug, rawPage);
  if (!data) notFound();
  const { brand, products, page } = data;
  const basePath = `/brands/${slug}`;
  const pagePath = `${basePath}/page/${page}`;
  const pages = crawlPageCount(products.length);

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Brands", href: "/brands" },
          { label: brand.name, href: basePath },
          { label: `Page ${page}` },
        ]}
        currentPath={pagePath}
      />
      <section className="px-4 pb-4 pt-4 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-2xl font-black sm:text-3xl">
            {brand.name} finds – page {page} of {pages}
          </h1>
          <p className="mt-2 text-sm text-muted">
            All {products.length.toLocaleString("en-US")} {brand.name} finds, in the same order as the{" "}
            <Link href={basePath} className="font-bold text-accent hover:underline">
              {brand.name} page
            </Link>
            .
          </p>
        </div>
      </section>
      <section className="px-4 pb-6 sm:px-6">
        <div className="mx-auto max-w-7xl space-y-6">
          <ProductGrid products={crawlPageItems(products, page)} />
          <CrawlPager basePath={basePath} total={products.length} current={page} label={`${brand.name} finds pages`} />
        </div>
      </section>
    </>
  );
}
