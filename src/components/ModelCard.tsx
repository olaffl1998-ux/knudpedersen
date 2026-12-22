"use client";

import Link from "next/link";
import { useEn } from "@/lib/useEn";
import { L } from "@/lib/i18n";
import { getBrand, modelHref, modelKey, type Model } from "@/data/catalog";
import { priceText, thumb } from "@/lib/site";
import { HeartButton } from "./Wishlist";
import { CompareButton } from "./Compare";

export default function ModelCard({ model, eager }: { model: Model; eager?: boolean }) {
  const brand = getBrand(model.brand)!;
  const en = useEn();
  const label = `${brand.name} ${model.name}`;
  return (
    <article className="card">
      <div className="card__media">
        {model.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb(model.image)} alt={`${label}, reference ${model.ref}`} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} decoding="async" />
        ) : <div className="ph" aria-hidden="true">{en ? "[Product image]" : "[Produktbillede]"}</div>}
        <HeartButton id={`ur:${modelKey(model)}`} label={label} />
      </div>
      <div className="card__body">
        <span className="card__brand">{brand.name}</span>
        <Link className="card__name" href={L(modelHref(model), en)}>{model.name}</Link>
        <span className="card__meta"><span>{model.ref}</span>{model.size && <span className="card__size"><i aria-hidden="true"> · </i>{model.size}</span>}</span>
        <span className="card__price">{model.price > 0 && <small>{en ? "Rec. price" : "Vejl. pris"}</small>}{priceText(model.price, en)}</span>
        {!brand.rolex && <CompareButton id={modelKey(model)} label={label} />}
      </div>
    </article>
  );
}
