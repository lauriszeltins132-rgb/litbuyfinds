"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getBrandLogoPath } from "@/lib/brand-logos";
import { slugify } from "@/lib/product-href";

type BrandMarkProps = {
  name: string;
  linked?: boolean;
  size?: "sm" | "md";
  className?: string;
};

export default function BrandMark({
  name,
  linked = true,
  size = "sm",
  className = "",
}: BrandMarkProps) {
  const slug = slugify(name);
  const logo = getBrandLogoPath(slug);
  const px = size === "sm" ? 16 : 20;
  const href = `/brands/${slug}`;
  // On the brand's own page the link would point at itself.
  const isCurrentPage = usePathname() === href;

  const content = (
    <span className={`brand-mark brand-mark--${size} ${className}`.trim()}>
      {logo ? (
        <Image
          src={logo}
          alt=""
          width={px}
          height={px}
          className="brand-mark__logo"
          aria-hidden
        />
      ) : null}
      <span className="brand-mark__name">{name}</span>
    </span>
  );

  if (!linked || isCurrentPage) return content;

  return (
    <Link href={href} className="brand-mark__link">
      {content}
    </Link>
  );
}
