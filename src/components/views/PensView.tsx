import ProductZoom from "@/components/ProductZoom";
import type { Metadata } from "next";
import Link from "next/link";
import PenCard from "@/components/PenCard";
import { Breadcrumbs, JsonLd } from "@/components/Seo";
import { PENS_DA, PENS_LIVE, getPen, penHref, penName, pens, type PenKind } from "@/data/pens";
import { SITE_URL, business, formatPrice } from "@/lib/site";
import { L, altFor } from "@/lib/i18n";

/* ---------- Montblanc penne og tilbehør (/maerker/montblanc/penne-og-tilbehoer) ---------- */

const GROUPS: { kind: PenKind; da: string; en: string }[] = [
  { kind: "penne", da: "Penne", en: "Pens" },
  { kind: "tilbehoer", da: "Tilbehør", en: "Accessories" },
];
const crumbs = (en: boolean) => [
  { name: en ? "Watches" : "Mærker", href: en ? "/en/watches" : "/maerker" },
  { name: "Montblanc", href: L("/maerker/montblanc", en) },
  { name: en ? "Pens and accessories" : "Penne og tilbehør", href: L(PENS_DA, en) },
];

export function pensMeta(en: boolean): Metadata {
  return {
    title: en ? "Montblanc pens and accessories in Aarhus" : "Montblanc penne og tilbehør i Aarhus",
    description: en
      ? "See Montblanc pens and accessories at Knud Pedersen on Skt. Clemens Torv in Aarhus, with recommended retail prices."
      : "Se Montblanc penne og tilbehør hos Knud Pedersen på Skt. Clemens Torv i Aarhus, med vejledende priser.",
    alternates: altFor(PENS_DA, en),
    ...(PENS_LIVE ? {} : { robots: { index: false, follow: true } }),
  };
}

export function PensView({ en = false }: { en?: boolean }) {
  const T = (da: string, e: string) => (en ? e : da);
  const groups = GROUPS.map((g) => ({ ...g, list: pens.filter((p) => p.kind === g.kind) })).filter((g) => g.list.length);
  return (
    <>
      <div className="container"><Breadcrumbs en={en} items={crumbs(en)} /></div>
      <section className="container page-head">
        <span className="label">Montblanc</span>
        <h1>{T("Penne og tilbehør", "Pens and accessories")}</h1>
        <p className="lead">{T(`${pens.length} varer fra Montblanc med vejledende priser. Se dem i butikken på Skt. Clemens Torv.`, `${pens.length} items from Montblanc with recommended retail prices. See them in our store on Skt. Clemens Torv.`)}</p>
        <nav className="subcats" aria-label="Montblanc"><ul>
          {groups.length > 1 && groups.map((g) => <li key={g.kind}><a href={`#${g.kind}`}>{T(g.da, g.en)}</a></li>)}
          <li><Link href={L("/maerker/montblanc", en)}>{T("Montblanc-ure", "Montblanc watches")}</Link></li>
        </ul></nav>
      </section>
      <div className="container pens" style={{ paddingBottom: 120 }}>
        {groups.map((g) => (
          <section key={g.kind} id={g.kind} style={{ marginBottom: 72, scrollMarginTop: 120 }} aria-labelledby={`h-${g.kind}`}>
            <h2 id={`h-${g.kind}`}>{T(g.da, g.en)}</h2>
            <ul className="cards">{g.list.map((p) => <li key={p.slug}><PenCard pen={p} /></li>)}</ul>
          </section>
        ))}
      </div>
    </>
  );
}

/* ---------- Enkelt vare ---------- */

export const penParams = () => pens.map((p) => ({ slug: p.slug }));
export const hasPen = (slug: string) => !!getPen(slug);
const full = (name: string, ref: string) => `Montblanc ${name}${ref && !name.includes(ref) ? ` ${ref}` : ""}`;

export function penMeta(slug: string, en: boolean): Metadata {
  const p = getPen(slug);
  if (!p) return {};
  const title = full(penName(p, en), p.ref);
  return {
    title,
    description: en
      ? `See the ${title} at Knud Pedersen in Aarhus.${p.price ? ` Recommended retail price ${formatPrice(p.price)}.` : ""} Book an appointment or drop in.`
      : `Se ${title} hos Knud Pedersen i Aarhus.${p.price ? ` Vejledende pris ${formatPrice(p.price)}.` : ""} Book tid, eller kig forbi butikken.`,
    openGraph: p.image ? { images: [p.image] } : undefined,
    alternates: altFor(penHref(p), en),
  };
}

export function PenView({ slug, en = false }: { slug: string; en?: boolean }) {
  const p0 = getPen(slug)!;
  const p = { ...p0, name: penName(p0, en) };
  const T = (da: string, e: string) => (en ? e : da);
  const g = GROUPS.find((x) => x.kind === p.kind)!;
  const subject = full(p.name, p.ref);
  const href = L(penHref(p0), en);
  const related = pens.filter((x) => x.kind === p0.kind && x.slug !== p0.slug).sort((a, b) => Math.abs(a.price - p0.price) - Math.abs(b.price - p0.price)).slice(0, 4);
  return (
    <>
      <div className="container"><Breadcrumbs en={en} items={[...crumbs(en), { name: p.name, href }]} /></div>
      <section className="container pdp">
        <div className="pdp__media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {p.image ? <><img src={p.image} alt={subject} fetchPriority="high" /><ProductZoom src={p.image} alt={subject} en={en} /></> : <div className="ph" aria-hidden="true">{T("[Produktbillede]", "[Product image]")}</div>}
        </div>
        <div>
          <span className="label">Montblanc</span>
          <h1>{p.name}</h1>
          {p.ref && <p className="muted">{T("Varenr.", "Item no.")} {p.ref}</p>}
          <p className="pdp__price">{p.price ? <><small>{T("Vejledende udsalgspris", "Recommended retail price")}</small>{formatPrice(p.price)}</> : T("Pris på forespørgsel", "Price on request")}</p>
          <div className="btn-row">
            <Link className="btn" href={`${en ? "/en/book" : "/book-tid"}?emne=${encodeURIComponent(subject)}&formaal=andet`}>{T("Book tid og se varen", "Book an appointment to see it")}</Link>
            <a className="btn btn--outline" href={`tel:${business.phoneE164}`}>{T(`Ring ${business.phone}`, `Call +45 ${business.phone}`)}</a>
          </div>
          <p className="pdp__ask"><Link className="link-arrow" href={`${en ? "/en/visit" : "/kontakt"}?emne=${encodeURIComponent(subject)}#${en ? "message" : "besked"}`}>{T("Spørg, om varen er i butikken", "Ask if the item is in the store")}</Link></p>
          <p className="notice" style={{ marginTop: 24 }}>{T(`Varen kan ikke købes online. Du kan se den i butikken på ${business.street}.`, `The item cannot be bought online. You can see it in our store on ${business.street}.`)}</p>
          <dl className="specs" style={{ marginTop: 24 }}>
            <div><dt>Type</dt><dd>{T(g.da, g.en)}</dd></div>
            {p.ref && <div><dt>{T("Varenummer", "Item number")}</dt><dd>{p.ref}</dd></div>}
            <div><dt>{T("Mærke", "Brand")}</dt><dd>Montblanc</dd></div>
          </dl>
        </div>
      </section>
      {related.length > 0 && (
        <section className="section container pens">
          <h2>{T("Andre varer fra Montblanc", "More from Montblanc")}</h2>
          <ul className="cards">{related.map((r) => <li key={r.slug}><PenCard pen={r} /></li>)}</ul>
        </section>
      )}
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "Product", name: subject, sku: p.ref || undefined,
        image: p.image ? `${SITE_URL}${p.image}` : undefined, brand: { "@type": "Brand", name: "Montblanc" },
        url: `${SITE_URL}${href}`,
        ...(p.price ? { offers: { "@type": "Offer", priceCurrency: "DKK", price: p.price, availability: "https://schema.org/InStoreOnly", seller: { "@id": `${SITE_URL}/#butik` } } } : {}),
      }} />
    </>
  );
}
