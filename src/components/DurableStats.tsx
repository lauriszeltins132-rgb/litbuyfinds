"use client";

import { useEffect, useState } from "react";
import type { DayStatus, DurableSummary } from "@/lib/analytics-durable-read";

type Response = DurableSummary | { configured: false } | { configured: true; error: string };

const STATUS_NOTE: Record<DayStatus, string> = {
  "no-data": "not tracked (incomplete)",
  "partial-start": "partial (collection started)",
  today: "today so far",
  complete: "",
};

const METRICS = [
  { key: "buyClicks", label: "Buy clicks" },
  { key: "qcClicks", label: "QC clicks" },
  { key: "couponClicks", label: "Coupon clicks" },
  { key: "registerClicks", label: "Registration-link clicks" },
  { key: "sessions", label: "Coupon sessions" },
] as const;

/** Last 7 UTC days from the durable counters (survive deploys and cold starts). */
export default function DurableStats() {
  const [data, setData] = useState<Response | null>(null);

  useEffect(() => {
    fetch("/api/analytics/durable", { cache: "no-store" })
      .then((res) => res.json())
      .then(setData)
      .catch(() => setData({ configured: true, error: "unavailable" }));
  }, []);

  if (!data) return <p className="text-sm text-muted">Loading 7-day stats…</p>;
  if (!data.configured) return <p className="text-sm text-muted">Durable analytics is not connected.</p>;
  if ("error" in data) return <p className="text-sm text-muted">Could not load 7-day stats.</p>;

  const counted = data.days.filter((d) => d.status !== "no-data");
  const total = (key: (typeof METRICS)[number]["key"]) => counted.reduce((sum, d) => sum + d[key], 0);
  const max = Math.max(1, ...counted.map((d) => d.buyClicks + d.qcClicks + d.couponClicks));

  return (
    <section className="space-y-6 rounded-2xl border border-border bg-surface/40 p-6">
      <div>
        <h2 className="text-lg font-black">Last 7 days (durable)</h2>
        <p className="mt-1 text-sm text-muted">
          UTC days from Upstash Redis; survives deploys.{" "}
          {data.trackingSince
            ? `Tracking since ${data.trackingSince}; earlier days were not tracked.`
            : "No events recorded yet."}{" "}
          Days marked not tracked, partial or so far are incomplete.
          Coupon sessions count only /litbuy-coupons visitors.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {METRICS.map((m) => (
          <div key={m.key} className="rounded-2xl border border-border bg-surface/40 p-4">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">{m.label}</p>
            <p className="mt-2 text-2xl font-black text-foreground">{total(m.key)}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-[0.12em] text-muted">
              <th className="py-2">Day</th>
              {METRICS.map((m) => (
                <th key={m.key} className="py-2 text-right">{m.label}</th>
              ))}
              <th className="py-2 pl-4">Clicks</th>
            </tr>
          </thead>
          <tbody>
            {data.days.map((d) => (
              <tr key={d.date} className="border-t border-border">
                <td className="py-2">
                  {d.date}
                  {STATUS_NOTE[d.status] ? (
                    <span className="ml-2 text-xs text-muted">{STATUS_NOTE[d.status]}</span>
                  ) : null}
                </td>
                {METRICS.map((m) => (
                  <td key={m.key} className="py-2 text-right">{d.status === "no-data" ? "—" : d[m.key]}</td>
                ))}
                <td className="py-2 pl-4">
                  <div
                    className="h-2 rounded-full bg-accent"
                    style={{ width: `${((d.buyClicks + d.qcClicks + d.couponClicks) / max) * 100}%` }}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="font-black">Top products (7 days)</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {data.topProducts.length === 0 ? (
              <li className="text-muted">No product clicks yet.</li>
            ) : (
              data.topProducts.map((p, i) => (
                <li key={p.id} className="flex items-center justify-between gap-3">
                  <span className="text-muted">{i + 1}.</span>
                  <span className="flex-1 truncate font-medium text-foreground">{p.name}</span>
                  <span className="shrink-0 text-muted">{p.buyClicks} buy · {p.qcClicks} QC</span>
                </li>
              ))
            )}
          </ul>
        </div>
        <div>
          <h3 className="font-black">Top placements (7 days)</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {data.placements.length === 0 ? (
              <li className="text-muted">No placement events yet.</li>
            ) : (
              data.placements.map((p) => (
                <li key={p.location} className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-medium text-foreground">{p.location}</span>
                  <span className="text-muted">{p.impressions} views · {p.clicks} clicks · {p.ctr}% CTR</span>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </section>
  );
}
