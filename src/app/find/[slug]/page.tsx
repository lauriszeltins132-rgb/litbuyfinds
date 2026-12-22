import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import Breadcrumbs from "@/components/Breadcrumbs";
import ProductDetailView from "@/components/ProductDetailView";
import { resolveProductDisplayImage } from "@/lib/product-image-presentation";
import { getProductBadges } from "@/lib/product-badges";
import { getRnScore } from "@/lib/rn-score";
import ProductGrid from "@/components/ProductGrid";
import { getDisplayBrand } from "@/lib/product-validation";
import {
  getMoreFromBrand,
  getPopularInCategory,
  getSimilarFinds,
} from "@/lib/discovery";
import {
  getProductDescription,
  getProductFacts,
  getProductHighlights,
  getProductSeoDescription,
  getProductSeoTitle,
} from "@/lib/product-details";
import {
  getAllProductSlugs,
  getCanonicalProduct,
  getProductBySlug,
  getProductHref,
  getProductSlug,
  slugify,
} from "@/lib/slugs";
import {
  getLatestProducts,
  getTrendingProducts,
  isNoindexListing,
  isUnavailableListing,
} from "@/lib/products";
import { buildPageMetadata } from "@/lib/seo";
import RevealOnScroll from "@/components/RevealOnScroll";
import FloatingBackButton from "@/components/FloatingBackButton";
import BestOfLinks from "@/components/BestOfLinks";
import RelatedGuides from "@/components/RelatedGuides";
import RecordRecentlyViewed from "@/components/RecordRecentlyViewed";
import RecentlyViewedRail from "@/components/RecentlyViewedRail";
import TrackProductView from "@/components/TrackProductView";
import RelatedPages from "@/components/RelatedPages";
import TelegramDailyFindsCta from "@/components/TelegramDailyFindsCta";
import { getRelatedGuidesForProduct } from "@/lib/related-guides";
import { getCategoryFindsPagePath } from "@/lib/finds-authority";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = true;

/** Pre-render a capped set at build time; remaining PDPs generate on first visit. */
export async function generateStaticParams() {
  const priority = [
    ...getTrendingProducts(),
    ...getLatestProducts(),
  ];
  const seen = new Set<string>();
  const slugs: string[] = [];

  for (const product of priority) {
    const slug = getProductSlug(product);
    if (seen.has(slug)) continue;
    seen.add(slug);
    slugs.push(slug);
    if (slugs.length >= 200) break;
  }

  if (slugs.length < 200) {
    for (const slug of getAllProductSlugs()) {
      if (seen.has(slug)) continue;
      seen.add(slug);
      slugs.push(slug);
      if (slugs.length >= 200) break;
    }
  }

  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return {};

  const canonicalTarget = getCanonicalProduct(product);
  const metadata = buildPageMetadata({
    title: getProductSeoTitle(product),
    description: getProductSeoDescription(product),
    path: `/find/${getProductSlug(product)}`,
    // Another row of the same seller listing is canonical (duplicate canonical pilot).
    canonicalPath: canonicalTarget ? getProductHref(canonicalTarget) : undefined,
    image: product.image || undefined,
  });
  // Listing deleted at the seller: keep the page for visitors and links, but out of the index
  // unless the page still gets search traffic.
  return isNoindexListing(product.id)
    ? { ...metadata, robots: { index: false, follow: true } }
    : metadata;
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const canonicalSlug = getProductSlug(product);
  if (slug !== canonicalSlug) {
    permanentRedirect(`/find/${canonicalSlug}`);
  }

  const brand = getDisplayBrand(product);
  const similar = getSimilarFinds(product, 8);
  const moreFromBrand = brand ? getMoreFromBrand(product, brand) : [];
  const popularInCategory = getPopularInCategory(product);
  const categoryHref =
    product.group === "featured"
      ? product.category_slug === "trending-now"
        ? "/trending"
        : product.category_slug === "latest-finds"
          ? "/latest-finds"
          : "/latest"
      : `/categories/${product.category_slug}`;
  const categoryFindsHref = getCategoryFindsPagePath(product.category_slug);
  const facts = getProductFacts(product, categoryHref);
  const unavailable = isUnavailableListing(product.id);
  // A removed listing keeps only its QC badge: Trending/New/Editor's pick would advertise a dead item.
  const allBadges = getProductBadges(product, { maxBadges: 3 });
  const badges = unavailable ? allBadges.filter((badge) => badge.kind === "qc") : allBadges;

  const breadcrumbItems = [
    { label: "Home", href: "/" },
    { label: "Finds", href: "/finds" },
    { label: product.category, href: categoryHref },
    { label: facts.displayName },
  ];

  return (
    <>
      <FloatingBackButton />
      <TrackProductView product={product} />
      <RecordRecentlyViewed product={product} />
      <Breadcrumbs
        items={breadcrumbItems}
        currentPath={`/find/${slug}`}
        compact
      />

      <ProductDetailView
        product={product}
        facts={facts}
        description={getProductDescription(product)}
        highlights={getProductHighlights(product)}
        brand={brand}
        categoryHref={categoryHref}
        unavailable={unavailable}
        displayImage={resolveProductDisplayImage(product)}
        badges={badges}
        rnScore={getRnScore(product)}
      />

      {similar.length > 0 ? (
        <RevealOnScroll>
          <section id="similar-finds" className="scroll-mt-24 px-4 pt-4 sm:px-6">
            <div className="mx-auto max-w-7xl">
              <h2 className="text-xl font-black">Similar finds</h2>
              <p className="mt-1 text-sm text-muted">
                You might also like these picks in {product.category}
                {brand ? ` and ${brand}` : ""}.
              </p>
              <div className="mt-6">
                <ProductGrid products={similar} priorityCount={0} />
              </div>
            </div>
          </section>
        </RevealOnScroll>
      ) : null}

      {moreFromBrand.length > 0 ? (
        <RevealOnScroll>
          <section className="px-4 pt-4 sm:px-6">
            <div className="mx-auto max-w-7xl">
              <h2 className="text-xl font-black">More From This Brand</h2>
              <p className="mt-1 text-sm text-muted">
                Popular {brand} finds in the catalog.
              </p>
              <div className="mt-6">
                <ProductGrid products={moreFromBrand} priorityCount={0} />
              </div>
            </div>
          </section>
        </RevealOnScroll>
      ) : null}

      {popularInCategory.length > 0 ? (
        <RevealOnScroll>
          <section className="px-4 pt-4 sm:px-6">
            <div className="mx-auto max-w-7xl">
              <h2 className="text-xl font-black">Popular in {product.category}</h2>
              <p className="mt-1 text-sm text-muted">
                Trending picks from this category.
              </p>
              <div className="mt-6">
                <ProductGrid products={popularInCategory} priorityCount={0} />
              </div>
            </div>
          </section>
        </RevealOnScroll>
      ) : null}

      <RelatedGuides links={getRelatedGuidesForProduct(product)} />

      <BestOfLinks
        categorySlug={product.category_slug}
        brandSlug={brand ? slugify(brand) : undefined}
        maxPrice={product.price ?? undefined}
      />

      <RecentlyViewedRail excludeProductId={product.id} title="Your recently viewed" />
      <TelegramDailyFindsCta />
      <RelatedPages
        currentPath={`/find/${slug}`}
        brandSlug={brand ? slugify(brand) : undefined}
        categorySlug={product.category_slug}
      />

      <section className="px-4 pb-16 pt-4 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-center gap-4 text-center">
          <Link href="/latest-finds" className="text-sm font-bold text-accent hover:underline">
            Latest finds hub →
          </Link>
          <Link href="/finds" className="text-sm font-bold text-accent hover:underline">
            Finds hub →
          </Link>
          <Link href={categoryHref} className="text-sm font-bold text-accent hover:underline">
            Browse more in {product.category} →
          </Link>
          {categoryFindsHref ? (
            <Link href={categoryFindsHref} className="text-sm font-bold text-accent hover:underline">
              {product.category} finds page →
            </Link>
          ) : null}
          {brand ? (
            <Link
              href={`/brands/${slugify(brand)}`}
              className="text-sm font-bold text-accent hover:underline"
            >
              More {brand} finds →
            </Link>
          ) : null}
          <Link href="/litbuy-spreadsheet" className="text-sm font-bold text-muted hover:text-accent">
            LitBuy spreadsheet →
          </Link>
          <Link href="/best-rep-finds" className="text-sm font-bold text-muted hover:text-accent">
            Rep finds →
          </Link>
          <Link href="/litbuy-qc" className="text-sm font-bold text-muted hover:text-accent">
            QC finds database →
          </Link>
          <Link href="/litbuy-qc-photos" className="text-sm font-bold text-muted hover:text-accent">
            What are QC photos →
          </Link>
          <Link href="/trending" className="text-sm font-bold text-muted hover:text-accent">
            Trending finds →
          </Link>
          <Link href="/guides/beginner-guide-to-litbuy" className="text-sm font-bold text-muted hover:text-accent">
            Beginner guide →
          </Link>
        </div>
      </section>
    </>
  );
}
