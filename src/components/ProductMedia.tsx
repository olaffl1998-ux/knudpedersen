"use client";

import { useState } from "react";
import type { Billede } from "@/data/katalog";
import { thumb } from "@/lib/site";
import ProductZoom from "./ProductZoom";

/** Billedbeskrivelsen fra admin. På de engelske sider bruges den danske aldrig */
export const altText = (b: Billede | undefined, fallback: string, en: boolean) => (en ? b?.en : b?.da) || fallback;

/** Små billeder under det store. Vises kun, når varen har mere end ét billede */
export function Thumbs({ images, shot, onPick, en }: { images: Billede[]; shot: number; onPick: (i: number) => void; en: boolean }) {
  if (images.length < 2) return null;
  return (
    <ul className="pdp__thumbs" aria-label={en ? "Images" : "Billeder"}>
      {images.map((g, i) => (
        <li key={g.src}><button type="button" aria-current={i === shot || undefined} aria-label={`${en ? "Image" : "Billede"} ${i + 1}`} onClick={() => onPick(i)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={thumb(g.src)} alt="" loading="lazy" />
        </button></li>
      ))}
    </ul>
  );
}

/** Billeder af et smykke, en pen eller tilbehør */
export default function ProductMedia({ image, images, name, en }: { image?: string; images?: Billede[]; name: string; en: boolean }) {
  const [shot, setShot] = useState(0);
  const all = images?.length ? images : image ? [{ src: image }] : [];
  const b = all[Math.min(shot, all.length - 1)] as Billede | undefined;
  const alt = altText(b, name, en);
  return (
    <div>
      <div className="pdp__media">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {b ? <><img src={b.src} alt={alt} fetchPriority="high" /><ProductZoom key={b.src} src={b.src} alt={alt} en={en} /></> : <div className="ph" aria-hidden="true">{en ? "[Product image]" : "[Produktbillede]"}</div>}
      </div>
      <Thumbs images={all} shot={shot} onPick={setShot} en={en} />
    </div>
  );
}
