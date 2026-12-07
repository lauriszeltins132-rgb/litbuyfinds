"use client";

import Link from "next/link";
import { Fragment, type MouseEvent } from "react";
import HorizontalScrollArea from "@/components/HorizontalScrollArea";

type ChipItem = {
  label: string;
  count?: number;
  href: string;
  active?: boolean;
  /** Chips of another group (e.g. featured collections vs categories) get a divider before them. */
  group?: string;
};

type FilterChipsProps = {
  title: string;
  items: ChipItem[];
  allHref: string;
  allActive?: boolean;
  /** When set, chip clicks update filters immediately without waiting on the router. */
  onNavigate?: (href: string) => void;
  /** Draw a divider where `group` changes. */
  separateGroups?: boolean;
};

export default function FilterChips({
  title,
  items,
  allHref,
  allActive = false,
  onNavigate,
  separateGroups = false,
}: FilterChipsProps) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (!onNavigate) return;
    event.preventDefault();
    onNavigate(href);
  }

  const contentKey = `${items.length}-${allActive ? 1 : 0}`;
  const labels =
    title.toLowerCase() === "brands"
      ? { prev: "Previous brands", next: "Next brands" }
      : title.toLowerCase() === "categories"
        ? { prev: "Previous categories", next: "Next categories" }
        : { prev: `Previous ${title.toLowerCase()}`, next: `Next ${title.toLowerCase()}` };

  return (
    <div>
      <p className="control-label mb-3">{title}</p>
      <HorizontalScrollArea
        contentKey={contentKey}
        prevLabel={labels.prev}
        nextLabel={labels.next}
        compact
        className="flex flex-nowrap gap-2 overflow-x-auto pb-1"
      >
        <Link
          href={allHref}
          scroll={false}
          onClick={(event) => handleClick(event, allHref)}
          className={`control-chip shrink-0 ${allActive ? "control-chip-active" : ""}`}
        >
          All {title.toLowerCase()}
        </Link>

        {items.map((item, index) => (
          <Fragment key={item.href}>
            {separateGroups && index > 0 && item.group !== items[index - 1].group ? (
              <span aria-hidden className="mx-1 h-6 w-px shrink-0 self-center bg-border-strong" />
            ) : null}
            <Link
              href={item.href}
              scroll={false}
              onClick={(event) => handleClick(event, item.href)}
              className={`control-chip shrink-0 ${item.active ? "control-chip-active" : ""} ${
                item.count === 0 && !item.active ? "opacity-45" : ""
              }`}
            >
              <span>{item.label}</span>
              {item.count !== undefined && (
                <span className="text-xs opacity-70">{item.count}</span>
              )}
            </Link>
          </Fragment>
        ))}
      </HorizontalScrollArea>
    </div>
  );
}
