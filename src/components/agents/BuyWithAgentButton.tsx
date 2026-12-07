"use client";

import type { AgentId } from "@/lib/agents";
import {
  buildAgentProductUrl,
  getAgentById,
} from "@/lib/agents";
import type { Product } from "@/lib/types";
import { usePreferences } from "@/context/PreferencesContext";
import { useAgentModal } from "@/context/AgentModalContext";
import { trackProductContext } from "@/lib/analytics-events";
import AgentLogo from "./AgentLogo";

type BuyLocation = "product_card" | "product_page" | "product_sticky" | "product_modal" | "daily_drop";

type BuyWithAgentButtonProps = {
  product: Product;
  location: BuyLocation;
  /** Open agent picker before redirect (catalog cards) */
  showAgentPicker?: boolean;
  className?: string;
  compact?: boolean;
  appearance?: "primary" | "secondary";
};

export default function BuyWithAgentButton({
  product,
  location,
  showAgentPicker = false,
  className = "",
  compact = false,
  appearance = "primary",
}: BuyWithAgentButtonProps) {
  const { agentId } = usePreferences();
  const { openAgentModal } = useAgentModal();
  const agent = getAgentById(agentId);
  const buyUrl = buildAgentProductUrl(product, agentId);

  const label = agent.recommended
    ? compact
      ? "Buy"
      : `Buy with ${agent.name}`
    : `Buy with ${agent.name}`;

  const baseClass = compact
    ? "rounded-full bg-accent px-3 py-1.5 text-[11px] font-black text-background"
    : appearance === "secondary"
      ? "inline-flex items-center justify-center rounded-full border border-border px-6 py-3 text-sm font-bold text-foreground hover:border-accent/40"
      : "inline-flex items-center justify-center rounded-full bg-accent px-8 py-3.5 text-sm font-black text-background hover:bg-accent-hover";

  if (!product.affiliate_link && !buyUrl) {
    return null;
  }

  function handleBuyClick(event: React.MouseEvent) {
    if (showAgentPicker) {
      event.preventDefault();
      openAgentModal({
        product,
        redirectOnSelect: true,
        title: "Choose your preferred agent",
        location,
      });
      return;
    }

    trackProductContext("buy_click", product, location);
  }

  if (showAgentPicker) {
    return (
      <button
        type="button"
        onClick={handleBuyClick}
        className={`${baseClass} ${className}`}
        style={{ touchAction: "manipulation" }}
      >
        {compact ? "Buy" : label}
      </button>
    );
  }

  if (!buyUrl) {
    return (
      <button
        type="button"
        onClick={() =>
          openAgentModal({
            product,
            redirectOnSelect: true,
            location,
          })
        }
        className={`${baseClass} ${className}`}
      >
        {label}
      </button>
    );
  }

  return (
    <a
      href={buyUrl}
      target="_blank"
      rel="noopener noreferrer sponsored"
      onClick={handleBuyClick}
      className={`${baseClass} ${className}`}
    >
      {label}
    </a>
  );
}

/** One line under the Buy button: which agent the link opens, and a way to change it. */
export function AgentChoiceLine({ product }: { product: Product }) {
  const { agentId } = usePreferences();
  const { openAgentModal } = useAgentModal();
  const agent = getAgentById(agentId);

  return (
    <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
      <AgentLogo agentId={agentId} size="xs" />
      <span>
        via <span className="font-bold text-foreground">{agent.name}</span>
        {agent.recommended ? " · Recommended" : null}
      </span>
      <button
        type="button"
        onClick={() =>
          openAgentModal({
            product,
            redirectOnSelect: false,
            title: "Change your preferred agent",
          })
        }
        className="inline-flex min-h-10 items-center px-1 font-bold text-accent underline-offset-2 hover:underline"
      >
        Change agent
      </button>
    </p>
  );
}

export function getBuyButtonLabel(agentId: AgentId): string {
  const agent = getAgentById(agentId);
  return `Buy with ${agent.name}`;
}
