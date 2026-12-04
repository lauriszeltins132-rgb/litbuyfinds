import type { Metadata } from "next";
import DurableStats from "@/components/DurableStats";
import StatsDashboard from "@/components/StatsDashboard";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "Conversion Stats",
    description: "Internal conversion tracking summary for LitBuy Finds.",
    path: "/stats",
  }),
  robots: { index: false, follow: false },
};

export default function StatsPage() {
  return (
    <div className="px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
          Internal
        </p>
        <h1 className="mt-2 text-3xl font-black">Conversion dashboard</h1>
        <p className="mt-3 max-w-2xl text-sm text-muted">
          Lightweight tracking for register, buy, QC, Discord, and Telegram
          clicks. Events are sent to Vercel Analytics and aggregated here.
        </p>
        <div className="mt-8">
          <DurableStats />
        </div>
        <h2 className="mt-12 text-lg font-black">This server instance</h2>
        <p className="mt-1 text-sm text-muted">
          In-memory counts; reset on every deploy and cold start.
        </p>
        <div className="mt-4">
          <StatsDashboard />
        </div>
      </div>
    </div>
  );
}
