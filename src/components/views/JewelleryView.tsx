import ProductZoom from "@/components/ProductZoom";
import type { Metadata } from "next";
import Link from "next/link";
import { getJewelleryBrand, getPiece, jewelleryBrandList, pieceHref, pieceTypes, pieces, piecesFor } from "@/data/jewellery";
import PieceCard from "@/components/PieceCard";
import JewelleryFilter from "@/components/JewelleryFilter";
import { Breadcrumbs, JsonLd } from "@/components/Seo";
import BrandHero from "@/components/BrandHero";
import { jewelleryMedia } from "@/data/brandMedia";
import JewelleryStylePage from "@/components/brand/JewelleryStylePage";
import { jewelleryStyles } from "@/data/brandStyles";
import { getJewelleryCategory, jewelleryCategories, piecesOfType } from "@/data/categories";
import { MARC_HARIT_LIVE, SITE_URL, business, formatPrice } from "@/lib/site";
import { L, altFor, tr, trName } from "@/lib/i18n";

/* ---------- Smykkemærker og smykketyper (/smykker/<mærke eller type>) ---------- */

// Samme adresseniveau rummer både mærker (/smykker/marselis) og typer (/smykker/ringe)
export const jewelleryParams = () => [...jewelleryBrandList.map((b) => ({ brand: b.slug })), ...jewelleryCategories.map((c) => ({ brand: c.slug })), ...(MARC_HARIT_LIVE ? [{ brand: "marc-harit" }] : [])];
export const hasJewellery = (slug: string) => !!(getJewelleryCategory(slug) || getJewelleryBrand(slug) || (slug === "marc-harit" && MARC_HARIT_LIVE));

export function jewelleryMeta(slug: string, en: boolean): Metadata {
  if (slug === "marc-harit") return !MARC_HARIT_LIVE ? {} : en
    ? { title: "Marc'Harit pearls in Aarhus", description: "Pearl jewellery from Marc'Harit at Knud Pedersen on Skt. Clemens Torv in Aarhus. We also restring pearl necklaces.", alternates: altFor("/smykker/marc-harit", true) }
    : { title: "Marc'Harit perler i Aarhus", description: "Perlesmykker fra Marc'Harit hos Knud Pedersen på Skt. Clemens Torv i Aarhus. Vi trækker også perlekæder om.", alternates: altFor("/smykker/marc-harit", false) };
  const c = getJewelleryCategory(slug);
  if (c) return en
    ? { title: `${tr(c.label, true)} in Aarhus`, description: `${tr(c.intro, true)} See them at Knud Pedersen on Skt. Clemens Torv in Aarhus.`, alternates: altFor(`/smykker/${c.slug}`, true) }
    : { title: `${c.label} i Aarhus`, description: `${c.intro} Se dem hos Knud Pedersen på Skt. Clemens Torv i Aarhus.`, alternates: altFor(`/smykker/${c.slug}`, false) };
  const b = getJewelleryBrand(slug);
  if (!b) return {};
  return en
    ? { title: `${b.name} jewellery in Aarhus`, description: `See ${b.name} jewellery at Knud Pedersen on Skt. Clemens Torv in Aarhus. ${tr(b.intro, true)}`, alternates: altFor(`/smykker/${b.slug}`, true) }
    : { title: `${b.name} smykker i Aarhus`, description: `Se ${b.name} smykker hos Knud Pedersen på Skt. Clemens Torv i Aarhus. ${b.intro}`, alternates: altFor(`/smykker/${b.slug}`, false) };
}

function CategoryView({ slug, en }: { slug: string; en: boolean }) {
  const c = getJewelleryCategory(slug)!;
  const T = (da: string, e: string) => (en ? e : da);
  const list = piecesOfType(c.type);
  return (
    <>
      <div className="container"><Breadcrumbs en={en} items={[{ name: T("Smykker", "Jewellery"), href: L("/smykker", en) }, { name: tr(c.label, en), href: L(`/smykker/${c.slug}`, en) }]} /></div>
      <section className="container page-head">
        <span className="label">{T("Smykker", "Jewellery")}</span>
        <h1>{tr(c.label, en)}</h1>
        <p className="lead">{tr(c.intro, en)} {T(`${list.length} smykker. Vejledende priser.`, `${list.length} pieces. Recommended retail prices.`)}</p>
        <nav className="subcats" aria-label={T("Smykketyper", "Jewellery types")}><ul>
          <li><Link href={L("/smykker", en)}>{T("Alle smykker", "All jewellery")}</Link></li>
          {jewelleryCategories.map((x) => <li key={x.slug}><Link href={L(`/smykker/${x.slug}`, en)} aria-current={x.slug === c.slug ? "page" : undefined}>{tr(x.label, en)}</Link></li>)}
          <li><Link href="/vielsesringe" hrefLang={en ? "da" : undefined}>{T("Vielsesringe", "Wedding rings")}</Link></li>
        </ul></nav>
      </section>
      <div className="container" style={{ paddingBottom: 120 }}>
        <JewelleryFilter pieces={list}>
        {jewelleryBrandList.map((b) => {
          const group = list.filter((p) => p.brand === b.slug);
          if (!group.length) return null;
          return (
            <section key={b.slug} style={{ marginBottom: 72 }} aria-labelledby={`b-${b.slug}`}>
              <div className="section-head"><div><h2 id={`b-${b.slug}`}>{b.name}</h2></div><Link className="link-arrow" href={L(`/smykker/${b.slug}`, en)}>{T(`Alle fra ${b.name}`, `All from ${b.name}`)}</Link></div>
              <ul className="cards">{group.map((p) => <li key={p.slug}><PieceCard piece={p} /></li>)}</ul>
            </section>
          );
        })}
        </JewelleryFilter>
      </div>
    </>
  );
}

/** Marc'Harit-perler. Skjult, indtil butikken bekræfter mærket (MARC_HARIT_LIVE). Ingen produkter eller priser,
    før de findes i butikkens data: kun mærket, perleservice og booking */
function MarcHaritView({ en }: { en: boolean }) {
  const T = (da: string, e: string) => (en ? e : da);
  return (
    <>
      <div className="container"><Breadcrumbs en={en} items={[{ name: T("Smykker", "Jewellery"), href: L("/smykker", en) }, { name: "Marc'Harit", href: L("/smykker/marc-harit", en) }]} /></div>
      <section className="container page-head jw-head">
        <span className="label">{T("Perler", "Pearls")}</span>
        <h1>{T("Marc'Harit perler", "Marc'Harit pearls")}</h1>
        <p className="lead">{T("Se perlesmykkerne fra Marc'Harit i butikken på Skt. Clemens Torv. Vi trækker også perlekæder om i vores eget værksted.", "See the Marc'Harit pearl jewellery in our store on Skt. Clemens Torv. We also restring pearl necklaces in our own workshop.")}</p>
        {/* [Billeder, kollektioner og priser fra Marc'Harit leveres af butikken] */}
        <div className="btn-row" style={{ justifyContent: "center" }}>
          <Link className="btn" href={en ? "/en/book?formaal=smykker&maerke=marc-harit" : "/book-tid?formaal=smykker&maerke=marc-harit"}>{T("Book tid", "Book an appointment")}</Link>
          <Link className="btn btn--outline" href={L("/service", en)}>{T("Omtrækning af perlekæder", "Pearl restringing")}</Link>
        </div>
      </section>
    </>
  );
}

export function JewelleryView({ slug, en = false }: { slug: string; en?: boolean }) {
  if (slug === "marc-harit") return <MarcHaritView en={en} />;
  if (getJewelleryCategory(slug)) return <CategoryView slug={slug} en={en} />;
  const b = getJewelleryBrand(slug)!;
  if (jewelleryStyles[b.slug]) return <JewelleryStylePage b={b} s={jewelleryStyles[b.slug]} en={en} />;
  const T = (da: string, e: string) => (en ? e : da);
  const list = piecesFor(b.slug);
  return (
    <>
      <BrandHero name={b.name} eyebrow={T("Smykker", "Jewellery")} intro={tr(b.intro, en)} hero={jewelleryMedia[b.slug]?.hero} heroMobile={jewelleryMedia[b.slug]?.heroMobile} packshot={list.find((p) => p.image)?.image}>
        <Link className="btn btn--light" href={en ? "/en/book?formaal=smykker" : "/book-tid?formaal=smykker"}>{T("Book et møde", "Book an appointment")}</Link>
        {b.website && <a className="bh__play" href={b.website} target="_blank" rel="noopener">{T(`Besøg ${b.name}s hjemmeside`, `Visit the ${b.name} website`)}</a>}
      </BrandHero>
      <div className="container"><Breadcrumbs en={en} items={[{ name: T("Smykker", "Jewellery"), href: L("/smykker", en) }, { name: b.name, href: L(`/smykker/${b.slug}`, en) }]} /></div>
      <div className="container" style={{ paddingBottom: 120 }}>
        <JewelleryFilter pieces={list}>
        {pieceTypes.map((t) => {
          const group = list.filter((p) => p.type === t);
          if (!group.length) return null;
          return (
            <section key={t} style={{ marginBottom: 72 }} aria-labelledby={`t-${t}`}>
              <h2 id={`t-${t}`}>{tr(t, en)}</h2>
              <ul className="cards">{group.map((p) => <li key={p.slug}><PieceCard piece={p} /></li>)}</ul>
            </section>
          );
        })}
        </JewelleryFilter>
      </div>
    </>
  );
}

/* ---------- Smykker (/smykker/<mærke>/<smykke>) ---------- */

export const pieceParams = () => pieces.map((p) => ({ brand: p.brand, piece: p.slug }));
export const hasPiece = (brand: string, piece: string) => !!(getPiece(brand, piece) && getJewelleryBrand(brand));

export function pieceMeta(brand: string, piece: string, en: boolean): Metadata {
  const p0 = getPiece(brand, piece); const b = getJewelleryBrand(brand);
  if (!p0 || !b) return {};
  const p = { ...p0, name: trName(p0.name, en) };
  return {
    title: `${b.name} ${p.name}${p.ref ? ` ${p.ref}` : ""}${en ? " – jewellery in Aarhus" : ""}`,
    description: en
      ? `See the ${p.name}${p.ref ? ` (ref. ${p.ref})` : ""} from ${b.name} at Knud Pedersen in Aarhus.${p.price ? ` Recommended retail price ${formatPrice(p.price)}.` : ""} Book an appointment to see the piece in the store.`
      : `Se ${p.name}${p.ref ? ` (ref. ${p.ref})` : ""} fra ${b.name} hos Knud Pedersen i Aarhus.${p.price ? ` Vejledende pris ${formatPrice(p.price)}.` : ""} Book tid og se smykket i butikken.`,
    openGraph: p.image ? { images: [p.image] } : undefined,
    alternates: altFor(pieceHref(p0), en),
  };
}

export function PieceView({ brand, piece, en = false }: { brand: string; piece: string; en?: boolean }) {
  const p0 = getPiece(brand, piece)!; const b = getJewelleryBrand(brand)!;
  const p = { ...p0, name: trName(p0.name, en) };
  const T = (da: string, e: string) => (en ? e : da);
  const related = piecesFor(b.slug).filter((x) => x.type === p0.type && x.slug !== p0.slug).slice(0, 4);
  const subject = `${b.name} ${p.name}${p.ref ? ` ${p.ref}` : ""}`;
  const href = L(pieceHref(p0), en);
  return (
    <>
      <div className="container"><Breadcrumbs en={en} items={[{ name: T("Smykker", "Jewellery"), href: L("/smykker", en) }, { name: b.name, href: L(`/smykker/${b.slug}`, en) }, { name: p.name, href }]} /></div>
      <section className="container pdp">
        <div className="pdp__media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {p.image ? <><img src={p.image} alt={subject} fetchPriority="high" /><ProductZoom src={p.image} alt={subject} en={en} /></> : <div className="ph" aria-hidden="true">{T("[Produktbillede]", "[Product image]")}</div>}
        </div>
        <div>
          <span className="label">{b.name}</span>
          <h1>{p.name}</h1>
          {p.ref && <p className="muted">{T("Varenr.", "Item no.")} {p.ref}</p>}
          <p className="pdp__price">{p.price ? <><small>{T("Vejledende udsalgspris", "Recommended retail price")}</small>{formatPrice(p.price)}</> : T("Pris på forespørgsel", "Price on request")}</p>
          <div className="btn-row">
            <Link className="btn" href={`${en ? "/en/book" : "/book-tid"}?emne=${encodeURIComponent(subject)}&formaal=smykker`}>{T("Book tid og se smykket", "Book an appointment to see it")}</Link>
            <a className="btn btn--outline" href={`tel:${business.phoneE164}`}>{T(`Ring ${business.phone}`, `Call +45 ${business.phone}`)}</a>
          </div>
          <p className="pdp__ask"><Link className="link-arrow" href={`${en ? "/en/visit" : "/kontakt"}?emne=${encodeURIComponent(`${b.name} ${p.name}${p.ref ? `, ${T("varenr.", "item no.")} ${p.ref}` : ""}`)}&formaal=smykker#${en ? "message" : "besked"}`}>{T("Spørg, om smykket er i butikken", "Ask if the piece is in the store")}</Link></p>
          <p className="notice" style={{ marginTop: 24 }}>{T(`Smykket kan ikke købes online. Book en tid, så har vi det klar til dig i butikken på ${business.street}.`, `The piece cannot be bought online. Book an appointment and we will have it ready for you in the store on ${business.street}.`)}</p>
          <dl className="specs" style={{ marginTop: 24 }}>
            <div><dt>{tr("Type", en)}</dt><dd>{tr(p.type, en)}</dd></div>
            {p.metal && <div><dt>{tr("Metal", en)}</dt><dd>{tr(p.metal, en)}</dd></div>}
            {p.ref && <div><dt>{tr("Varenummer", en)}</dt><dd>{p.ref}</dd></div>}
            <div><dt>{tr("Mærke", en)}</dt><dd>{b.name}</dd></div>
          </dl>
        </div>
      </section>
      {related.length > 0 && (
        <section className="section container">
          <h2>{T(`Flere ${p.type.toLowerCase()} fra ${b.name}`, `More ${tr(p.type, true).toLowerCase()} from ${b.name}`)}</h2>
          <ul className="cards">{related.map((r) => <li key={r.slug}><PieceCard piece={r} /></li>)}</ul>
        </section>
      )}
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "Product", name: subject, sku: p.ref || undefined,
        image: p.image ? `${SITE_URL}${p.image}` : undefined, brand: { "@type": "Brand", name: b.name },
        url: `${SITE_URL}${href}`,
        ...(p.price ? { offers: { "@type": "Offer", priceCurrency: "DKK", price: p.price, availability: "https://schema.org/InStoreOnly", seller: { "@id": `${SITE_URL}/#butik` } } } : {}),
      }} />
    </>
  );
}
