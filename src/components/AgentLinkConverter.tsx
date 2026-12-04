"use client";

import { useRef, useState } from "react";
import { convertToLitBuyLink, type LinkConversion } from "@/lib/agent-link-converter";

const ERRORS = {
  empty: "Paste a Weidian product link or an agent link first.",
  unrecognized:
    "That doesn't look like a Weidian or agent product link. Copy the full link from the product page and try again.",
} as const;

export default function AgentLinkConverter() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<LinkConversion | null>(null);
  const [copied, setCopied] = useState<boolean | "failed">(false);
  const outputRef = useRef<HTMLInputElement>(null);

  function convert(event: React.FormEvent) {
    event.preventDefault();
    setCopied(false);
    setResult(convertToLitBuyLink(input));
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // In-app browsers often block the clipboard: select the link so it can be copied by hand.
      outputRef.current?.select();
      setCopied("failed");
    }
  }

  const message =
    result && !result.ok
      ? result.reason === "unsupported"
        ? `${result.platform} links aren't supported yet — only Weidian items can be converted. Open the item on LitBuy and search for it there instead.`
        : ERRORS[result.reason]
      : null;

  return (
    <section
      aria-labelledby="agent-link-converter-title"
      className="mt-8 rounded-2xl border border-border bg-surface/40 p-5 sm:p-6"
    >
      <h2 id="agent-link-converter-title" className="text-xl font-black text-foreground">
        Convert a link to LitBuy
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Paste a Weidian link or another agent&apos;s Weidian product link (HipoBuy, OopBuy, KakoBuy and
        similar). Taobao, Tmall and 1688 links are not supported yet.
      </p>
      <form onSubmit={convert} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="agent-link-input" className="sr-only">
          Product link
        </label>
        <input
          id="agent-link-input"
          type="text"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="https://weidian.com/item.html?itemID=…"
          className="min-h-11 w-full min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-base text-foreground placeholder:text-muted/70 focus:border-accent focus:outline-none"
        />
        <button
          type="submit"
          className="min-h-11 shrink-0 rounded-xl bg-accent px-5 text-sm font-black text-black hover:opacity-90"
        >
          Convert
        </button>
      </form>

      <div aria-live="polite" className="mt-4">
        {message ? <p className="text-sm font-semibold text-red-400">{message}</p> : null}
        {result?.ok ? (
          <div className="space-y-3">
            <input
              ref={outputRef}
              readOnly
              value={result.url}
              aria-label="LitBuy link"
              onFocus={(event) => event.currentTarget.select()}
              className="w-full min-w-0 rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs text-foreground"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => copy(result.url)}
                className="min-h-11 rounded-xl border border-border px-4 text-sm font-bold text-foreground hover:border-accent/40 hover:text-accent"
              >
                {copied === true ? "Copied ✓" : "Copy link"}
              </button>
              <a
                href={result.url}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="inline-flex min-h-11 items-center rounded-xl bg-accent px-4 text-sm font-black text-black hover:opacity-90"
              >
                Open on LitBuy
              </a>
            </div>
            {copied === "failed" ? (
              <p className="text-xs font-semibold text-foreground">
                Your browser blocked copying. The link above is selected — copy it manually.
              </p>
            ) : null}
            <p className="text-xs text-muted">
              Weidian item {result.itemId}. Check the color, size and photos on LitBuy before you pay.
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
