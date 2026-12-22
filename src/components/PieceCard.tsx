"use client";

import Link from "next/link";
import { useEn } from "@/lib/useEn";
import { L } from "@/lib/i18n";
import { getJewelleryBrand, pieceHref, pieceName, type Piece } from "@/data/jewellery";
import { formatPrice, thumb } from "@/lib/site";
import { HeartButton } from "./Wishlist";

export default function PieceCard({ piece }: { piece: Piece }) {
  const brand = getJewelleryBrand(piece.brand)!;
  const en = useEn();
  const name = pieceName(piece, en);
  const label = `${brand.name} ${name}`;
  return (
    <article className="card">
      <div className="card__media">
        {piece.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb(piece.image)} alt={label} loading="lazy" decoding="async" />
        ) : <div className="ph" aria-hidden="true">{en ? "[Product image]" : "[Produktbillede]"}</div>}
        <HeartButton id={`smykke:${piece.brand}/${piece.slug}`} label={label} />
      </div>
      <div className="card__body">
        <span className="card__brand">{brand.name}</span>
        <Link className="card__name" href={L(pieceHref(piece), en)}>{name}</Link>
        {piece.ref && <span className="card__meta">{piece.ref}</span>}
        <span className="card__price">{piece.price ? <><small>{en ? "Rec. price" : "Vejl. pris"}</small>{formatPrice(piece.price)}</> : en ? "Price on request" : "Pris på forespørgsel"}</span>
      </div>
    </article>
  );
}
