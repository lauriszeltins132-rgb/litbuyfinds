import type { Metadata } from "next";
import Breadcrumbs from "@/components/Breadcrumbs";
import ProductGrid from "@/components/ProductGrid";
import SignupCard from "@/components/SignupCard";
import SchemaScript from "@/components/SchemaScript";
import {
  getNewThisMonth,
  getNewThisWeek,
  getNewToday,
  getRecencyPool,
} from "@/lib/recency";
import { buildCollectionPageSchema } from "@/lib/schema";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Recently Added LitBuy Finds",
  description:
    "See the newest LitBuy finds from the latest catalog sync — today's rotation, the newest imports and recent additions. Fresh sneakers, streetwear, and accessories from the latest catalog sync.",
  path: "/recently-added",
});

const SECTIONS = [
  {
    id: "today",
    title: "Today's rotation",
    description:
      "A daily rotating selection from the Latest Finds sheet and the newest catalog rows.",
    getProducts: () => getNewToday(24),
  },
  {
    id: "week",
    title: "Newest additions",
    description:
      "The newest Latest Finds rows, then the newest catalog rows.",
    getProducts: () => getNewThisWeek(24),
  },
  {
    id: "month",
    title: "Recent additions",
    description:
      "The full Latest Finds sheet plus recent catalog additions.",
    getProducts: () => getNewThisMonth(48),
  },
] as const;

export default function RecentlyAddedPage() {
  const pool = getRecencyPool();

  return (
    <>
      <SchemaScript
        data={buildCollectionPageSchema({
          name: "Recently Added Finds",
          description:
            "Newest products added to the LitBuy Finds catalog.",
          path: "/recently-added",
          numberOfItems: pool.length,
        })}
      />

      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Recently Added" },
        ]}
        currentPath="/recently-added"
      />

      <section className="px-4 pb-6 pt-4 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
            Fresh catalog
          </p>
          <h1 className="mt-3 text-3xl font-black sm:text-4xl">Recently Added</h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted">
            The newest listings from the LitBuy Finds catalog — pulled from the
            Latest Finds sheet and recent catalog updates. This page updates
            automatically when the dataset changes.
          </p>
          <p className="mt-3 text-sm text-muted">
            {pool.length.toLocaleString()} items in the recency pool
          </p>
        </div>
      </section>

      <SignupCard location="recently_added" variant="compact" />

      {SECTIONS.map((section) => {
        const products = section.getProducts();
        if (products.length === 0) return null;

        return (
          <section
            key={section.id}
            id={section.id}
            className="scroll-mt-24 px-4 pb-12 sm:px-6"
          >
            <div className="mx-auto max-w-7xl">
              <h2 className="text-xl font-black sm:text-2xl">{section.title}</h2>
              <p className="mt-2 max-w-2xl text-sm text-muted">
                {section.description}
              </p>
              <p className="mt-1 text-xs text-muted">
                {products.length.toLocaleString()} finds shown
              </p>
              <div className="mt-6">
                <ProductGrid products={products} />
              </div>
            </div>
          </section>
        );
      })}
    </>
  );
}
