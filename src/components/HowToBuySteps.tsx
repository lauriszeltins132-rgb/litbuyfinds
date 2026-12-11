import RegisterLink from "@/components/RegisterLink";
import { REGISTER_CTA_LABEL } from "@/lib/constants";

const STEPS = [
  {
    title: "Create or log in to LitBuy",
    body: "You need a free LitBuy agent account before opening product links.",
  },
  {
    title: "Open the product link",
    body: "Tap Buy on LitBuy Finds to open this exact listing and confirm size and price.",
  },
  null, // QC step: depends on whether the listing has a QC link
  {
    title: "Add it to your haul",
    body: "Store items in your warehouse, combine shipments, and ship when ready.",
  },
] as const;

const QC_STEP = {
  title: "Check QC photos",
  body: "Review the community QC photos linked here, then request warehouse photos after your order arrives.",
};
const NO_QC_STEP = {
  title: "Request warehouse photos",
  body: "Request warehouse photos of your item after it arrives at the LitBuy warehouse.",
};

export default function HowToBuySteps({ hasQc }: { hasQc: boolean }) {
  const steps = STEPS.map((step) => step ?? (hasQc ? QC_STEP : NO_QC_STEP));
  return (
    <section className="mt-8 rounded-2xl border border-border bg-surface/35 p-5 sm:p-6">
      <h2 className="text-lg font-black">How to buy this item</h2>
      <ol className="mt-5 space-y-4">
        {steps.map((step, index) => (
          <li key={step.title} className="flex gap-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-accent/30 bg-accent/10 text-sm font-black text-accent">
              {index + 1}
            </span>
            <div>
              <p className="font-bold text-foreground">{step.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <RegisterLink
        location="product_signup_block"
        className="mt-6 inline-flex items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-black text-background transition hover:bg-accent-hover"
      >
        {REGISTER_CTA_LABEL}
      </RegisterLink>
    </section>
  );
}
