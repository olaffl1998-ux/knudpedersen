"use client";

import Link from "next/link";
import { useEn } from "@/lib/useEn";
import { L } from "@/lib/i18n";
import { penHref, penName, type Pen } from "@/data/pens";
import { formatPrice, thumb } from "@/lib/site";
import { HeartButton } from "./Wishlist";

export default function PenCard({ pen }: { pen: Pen }) {
  const en = useEn();
  const name = penName(pen, en);
  const label = `Montblanc ${name}`;
  return (
    <article className="card">
      <div className="card__media">
        {pen.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb(pen.image)} alt={label} loading="lazy" decoding="async" />
        ) : <div className="ph" aria-hidden="true">{en ? "[Product image]" : "[Produktbillede]"}</div>}
        <HeartButton id={`pen:${pen.slug}`} label={label} />
      </div>
      <div className="card__body">
        <span className="card__brand">Montblanc</span>
        <Link className="card__name" href={L(penHref(pen), en)}>{name}</Link>
        {pen.ref && <span className="card__meta">{pen.ref}</span>}
        <span className="card__price">{pen.price ? <><small>{en ? "Rec. price" : "Vejl. pris"}</small>{formatPrice(pen.price)}</> : en ? "Price on request" : "Pris på forespørgsel"}</span>
      </div>
    </article>
  );
}
