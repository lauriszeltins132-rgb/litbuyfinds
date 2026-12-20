import Link from "next/link";
import { getAllGuides } from "@/lib/guides";
import { getCategories, getAllProducts } from "@/lib/products";
import { getBrandsFromProducts } from "@/lib/brands";
import { SHARE_COLLECTION_SLUGS, SHARE_COLLECTIONS, HIDDEN_COLLECTION_SLUGS } from "@/lib/share-collections";

const FEATURED_BRAND_SLUGS = [
  "nike",
  "jordan",
  "adidas",
  "moncler",
  "stussy",
  "gucci",
  "louis-vuitton",
  "supreme",
  "stone-island",
  "balenciaga",
  "chrome-hearts",
  "bape",
];

const FEATURED_CATEGORY_SLUGS = [
  "shoes",
  "hoodies-and-pants",
  "coats-and-jackets",
  "accessories",
  "electronics",
];

const FEATURED_GUIDE_PATHS = [
  "/guides",
  "/how-to-use-litbuy",
  "/how-to-buy-reps",
  "/what-are-qc-photos",
  "/how-to-save-on-shipping",
  "/guides/beginner-guide-to-litbuy",
  "/guides/how-to-use-litbuy-finds",
  "/litbuy-qc",
  "/litbuy-spreadsheet",
  "/latest-finds",
  "/best-sneaker-finds",
  "/best-clothing-finds",
  "/best-designer-finds",
  "/sneaker-finds",
  "/discord-litbuy",
  "/guides/how-to-buy-from-weidian",
  "/guides/how-to-find-good-reps",
  "/guides/how-to-check-qc-photos",
  "/guides/how-shipping-works-with-agents",
];

const FEATURED_COLLECTION_SLUGS = [
  "best-nike-finds",
  "best-jordan-finds",
  "best-moncler-finds",
  "best-sneakers",
  "best-jackets",
  "best-hoodies",
  "best-qc-approved-finds",
  "trending-this-week",
  "best-under-50",
];

const FEATURED_HUB_PATHS = [
  { href: "/finds", label: "Finds database hub" },
  { href: "/latest-finds", label: "Latest finds" },
  { href: "/litbuy-spreadsheet", label: "LitBuy spreadsheet" },
  { href: "/litbuy-finds", label: "LitBuy finds" },
  { href: "/rep-finds", label: "Rep finds" },
  { href: "/litbuy-qc", label: "QC finds database" },
  { href: "/best-rep-finds", label: "Best rep finds" },
  { href: "/sneaker-finds", label: "Sneaker finds" },
  { href: "/clothing-finds", label: "Clothing finds" },
  { href: "/hoodie-finds", label: "Hoodie finds" },
  { href: "/jacket-finds", label: "Jacket finds" },
  { href: "/best-sneaker-finds", label: "Best sneakers" },
  { href: "/best-clothing-finds", label: "Best clothing" },
  { href: "/brands/nike", label: "Nike finds" },
  { href: "/brands", label: "Brand directory" },
  { href: "/categories", label: "Category database" },
  { href: "/guides", label: "Guides hub" },
];

type RelatedPagesProps = {
  currentPath?: string;
  brandSlug?: string;
  categorySlug?: string;
};

export default function RelatedPages({
  currentPath,
  brandSlug,
  categorySlug,
}: RelatedPagesProps) {
  const products = getAllProducts();
  const brands = getBrandsFromProducts(products)
    .filter((b) => b.slug !== brandSlug)
    .sort((a, b) => {
      const aFeatured = FEATURED_BRAND_SLUGS.indexOf(a.slug);
      const bFeatured = FEATURED_BRAND_SLUGS.indexOf(b.slug);
      if (aFeatured >= 0 && bFeatured >= 0) return aFeatured - bFeatured;
      if (aFeatured >= 0) return -1;
      if (bFeatured >= 0) return 1;
      return b.count - a.count;
    })
    .slice(0, 5);

  const categories = getCategories()
    .filter((c) => c.group === "category" && c.slug !== categorySlug)
    .sort((a, b) => {
      const aF = FEATURED_CATEGORY_SLUGS.indexOf(a.slug);
      const bF = FEATURED_CATEGORY_SLUGS.indexOf(b.slug);
      if (aF >= 0 && bF >= 0) return aF - bF;
      if (aF >= 0) return -1;
      if (bF >= 0) return 1;
      return b.count - a.count;
    })
    .slice(0, 5);

  const guides = getAllGuides()
    .filter((g) => g.path !== currentPath)
    .sort((a, b) => {
      const aF = FEATURED_GUIDE_PATHS.indexOf(a.path);
      const bF = FEATURED_GUIDE_PATHS.indexOf(b.path);
      if (aF >= 0 && bF >= 0) return aF - bF;
      if (aF >= 0) return -1;
      if (bF >= 0) return 1;
      return 0;
    })
    .slice(0, 5);

  const collections = FEATURED_COLLECTION_SLUGS.filter((slug) => !HIDDEN_COLLECTION_SLUGS.has(slug))
    .map((slug) => SHARE_COLLECTIONS[slug])
    .filter((c) => c.path !== currentPath)
    .slice(0, 5);

  return (
    <section className="px-4 pb-6 sm:px-6">
      <div className="mx-auto max-w-7xl rounded-2xl border border-border bg-surface/30 p-5">
        <h2 className="text-sm font-bold uppercase tracking-[0.16em] text-muted">
          Related pages
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {FEATURED_HUB_PATHS.filter((link) => link.href !== currentPath).map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="rounded-full border border-accent/30 bg-accent/5 px-3 py-1 text-xs font-bold text-accent hover:border-accent"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Brands</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {brands.map((brand) => (
                <li key={brand.slug}>
                  <Link
                    href={`/brands/${brand.slug}`}
                    className="rounded-full border border-border px-3 py-1 text-xs font-bold hover:border-accent/40 hover:text-accent"
                  >
                    {brand.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">
              Categories
            </p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {categories.map((cat) => (
                <li key={cat.slug}>
                  <Link
                    href={cat.href}
                    className="rounded-full border border-border px-3 py-1 text-xs font-bold hover:border-accent/40 hover:text-accent"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">
              Collections
            </p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {collections.map((col) => (
                <li key={col.slug}>
                  <Link
                    href={col.path}
                    className="rounded-full border border-border px-3 py-1 text-xs font-bold hover:border-accent/40 hover:text-accent"
                  >
                    {col.h1}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Guides</p>
            <ul className="mt-2 space-y-2 text-sm">
              {guides.map((guide) => (
                <li key={guide.path}>
                  <Link href={guide.path} className="text-muted hover:text-accent">
                    {guide.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
