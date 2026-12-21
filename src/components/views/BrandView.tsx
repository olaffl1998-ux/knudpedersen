import type { Metadata } from "next";
import Link from "next/link";
import { collectionSlug, getBrand, getModelsForBrand, models, nonRolexBrands, priceBands } from "@/data/catalog";
import ModelCard from "@/components/ModelCard";
import { Breadcrumbs } from "@/components/Seo";
import { business } from "@/lib/site";
import BrandHero from "@/components/BrandHero";
import Carousel from "@/components/Carousel";
import Catalog from "@/components/Catalog";
import { toItems } from "@/lib/watchItems";
import { brandMedia } from "@/data/brandMedia";
import TudorPage from "@/components/tudor/TudorPage";
import BrandStylePage from "@/components/brand/BrandStylePage";
import { brandStyles } from "@/data/brandStyles";
import { getWatchCategory, watchCategories } from "@/data/categories";
import { L, altFor, tr } from "@/lib/i18n";

/* ---------- Mærkesider (/maerker/<mærke> og /en/watches/<mærke>) ---------- */

export const brandParams = () => nonRolexBrands.map((b) => ({ brand: b.slug }));

export function brandMeta(slug: string, en: boolean): Metadata {
  const b = getBrand(slug);
  if (!b || b.rolex) return {};
  const tudor = b.slug === "tudor";
  const intro = tr(b.intro, en);
  return {
    title: en ? (tudor ? "Official Tudor retailer in Aarhus" : `${b.name} in Aarhus – authorised retailer`) : tudor ? "Officiel Tudor-forhandler i Aarhus" : `${b.name} i Aarhus – autoriseret forhandler`,
    description: (en
      ? `${tudor ? "Knud Pedersen is an official Tudor retailer" : `See ${b.name}`} on Skt. Clemens Torv in Aarhus. ${intro}`
      : `${tudor ? "Knud Pedersen er officiel Tudor-forhandler" : `Se ${b.name}`} på Skt. Clemens Torv i Aarhus. ${intro}`).slice(0, 158),
    alternates: altFor(`/maerker/${b.slug}`, en),
  };
}

export function BrandView({ slug, en = false }: { slug: string; en?: boolean }) {
  const b = getBrand(slug)!;
  if (b.slug === "tudor") return <TudorPage en={en} />;
  if (brandStyles[b.slug]) return <BrandStylePage b={b} s={brandStyles[b.slug]} en={en} />;
  const T = (da: string, e: string) => (en ? e : da);
  const list = getModelsForBrand(b.slug);
  const collections = Array.from(new Set(list.map((m) => m.collection).filter(Boolean))) as string[];
  const media = brandMedia[b.slug] ?? {};
  const withImg = list.filter((m) => m.image);
  const book = `${en ? "/en/book" : "/book-tid"}?maerke=${b.slug}`;
  const base = en ? "/en/watches" : "/maerker";
  // Populære modeller: én pr. kollektion først, så resten
  const seen = new Set<string>();
  const popular = [...withImg.filter((m) => { const k = m.collection ?? m.name; if (seen.has(k)) return false; seen.add(k); return true; }), ...withImg].filter((m, i, a) => a.indexOf(m) === i).slice(0, 10);
  return (
    <>
      {/* Mærkesider godkendes mod mærkets retailer guidelines før lancering */}
      <BrandHero name={b.name} eyebrow={T("Autoriseret forhandler", "Authorised retailer")} intro={tr(b.intro, en)} hero={media.hero} heroMobile={media.heroMobile} packshot={withImg[0]?.image} video={media.video}>
        <Link className="btn btn--light" href={book}>{T(`Book et møde om ${b.name}`, `Book an appointment about ${b.name}`)}</Link>
      </BrandHero>
      <div className="container"><Breadcrumbs en={en} items={[{ name: T("Mærker", "Watches"), href: base }, { name: b.name, href: `${base}/${b.slug}` }]} /></div>

      {popular.length > 1 && (
        <section className="section ed-featured">
          <div className="container">
            <Carousel title={T(`Populære ${b.name}-modeller`, `Popular ${b.name} models`)} action={<a className="link-arrow" href="#alle-ure">{T(`Alle ${list.length} ure`, `All ${list.length} watches`)}</a>}>
              {popular.map((m) => <li key={m.slug}><ModelCard model={m} /></li>)}
            </Carousel>
          </div>
        </section>
      )}

      {collections.length > 1 && (
        <section className="section section--white">
          <div className="container">
            <div className="section-head"><div><span className="label">{T("Kollektioner", "Collections")}</span><h2>{T(`${b.name}s kollektioner`, `${b.name}'s collections`)}</h2></div></div>
            <ul className="col-tiles">
              {collections.map((c) => {
                const g = list.filter((m) => m.collection === c);
                const img = g.find((m) => m.image)?.image;
                return (
                  <li key={c}><Link href={`${base}/${b.slug}/${collectionSlug(c)}`} className="col-tile">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <span className="col-tile__media">{img && <img src={img} alt="" loading="lazy" />}</span>
                    <strong>{c}</strong><span>{g.length} {en ? (g.length === 1 ? "watch" : "watches") : g.length === 1 ? "ur" : "ure"}</span>
                  </Link></li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      <section className="section" id="alle-ure">
        <div className="container">
          <div className="section-head"><div><span className="label">{T("Udvalget", "The selection")}</span><h2>{T(`Alle ${b.name}-ure`, `All ${b.name} watches`)}</h2></div><a className="btn btn--outline" href={`tel:${business.phoneE164}`}>{T(`Ring ${business.phone}`, `Call +45 ${business.phone}`)}</a></div>
          {list.length === 0
            ? <div className="empty"><p>{T(`Kontakt os for at se udvalget fra ${b.name} i butikken.`, `Contact us to see the ${b.name} selection in the store.`)}</p><p className="btn-row" style={{ justifyContent: "center" }}><Link className="btn" href={book}>{T("Book et møde", "Book an appointment")}</Link></p></div>
            : <Catalog items={toItems(list)} bandOrder={priceBands.map((x) => x.label)} />}
        </div>
      </section>
    </>
  );
}

/* ---------- Kollektioner (/maerker/<mærke>/<kollektion>) ---------- */

export const collectionParams = () =>
  nonRolexBrands.flatMap((b) =>
    Array.from(new Set(getModelsForBrand(b.slug).map((m) => m.collection).filter(Boolean) as string[])).map((c) => ({ brand: b.slug, kollektion: collectionSlug(c) })),
  );
const findCollection = (brand: string, k: string) => {
  const b = getBrand(brand);
  if (!b || b.rolex) return null;
  const list = getModelsForBrand(b.slug).filter((m) => m.collection && collectionSlug(m.collection) === k);
  return list.length ? { b, list, name: list[0].collection! } : null;
};
export const hasCollection = (brand: string, k: string) => !!findCollection(brand, k);

export function collectionMeta(brand: string, k: string, en: boolean): Metadata {
  const f = findCollection(brand, k);
  if (!f) return {};
  return en
    ? { title: `${f.b.name} ${f.name} in Aarhus`, description: `See ${f.b.name} ${f.name} at Knud Pedersen on Skt. Clemens Torv in Aarhus. ${f.list.length} models with recommended retail prices.`, alternates: altFor(`/maerker/${f.b.slug}/${k}`, true) }
    : { title: `${f.b.name} ${f.name} i Aarhus`, description: `Se ${f.b.name} ${f.name} hos Knud Pedersen på Skt. Clemens Torv i Aarhus. ${f.list.length} modeller med vejledende priser.`, alternates: altFor(`/maerker/${f.b.slug}/${k}`, false) };
}

export function CollectionView({ brand, k, en = false }: { brand: string; k: string; en?: boolean }) {
  const { b, list, name } = findCollection(brand, k)!;
  const T = (da: string, e: string) => (en ? e : da);
  const base = en ? "/en/watches" : "/maerker";
  const others = Array.from(new Set(getModelsForBrand(b.slug).map((m) => m.collection).filter(Boolean) as string[]));
  const tudor = b.slug === "tudor";
  return (
    <div className={tudor ? "td td-col" : undefined}>
      {tudor && <link rel="stylesheet" href="/fonts/archivo-wdth-wght-75-100-600-900.css" precedence="default" />}
      <div className="container"><Breadcrumbs en={en} items={[{ name: b.name, href: `${base}/${b.slug}` }, { name, href: `${base}/${b.slug}/${k}` }]} /></div>
      <section className="container page-head">
        <span className="label">{b.name}</span>
        <h1 className={tudor ? "td-h1" : undefined}>{tudor ? `Tudor ${name}` : name}</h1>
        <p className="lead">{en
          ? `${list.length} ${list.length === 1 ? "model" : "models"} from ${b.name} ${name}. Recommended retail prices. Book an appointment and we will have the watches ready for you.`
          : `${list.length} ${list.length === 1 ? "model" : "modeller"} fra ${b.name} ${name}. Vejledende priser. Book et møde, så har vi urene klar til dig.`}</p>
        <nav className="subcats" aria-label={T("Kollektioner", "Collections")}><ul>
          <li><Link href={`${base}/${b.slug}`}>{T(`Alle ${b.name}`, `All ${b.name}`)}</Link></li>
          {others.map((c) => <li key={c}><Link href={`${base}/${b.slug}/${collectionSlug(c)}`} aria-current={collectionSlug(c) === k ? "page" : undefined}>{c}</Link></li>)}
        </ul></nav>
      </section>
      <section className="container" style={{ paddingBottom: 120 }}>
        <ul className="cards">{list.map((m) => <li key={m.slug}><ModelCard model={m} /></li>)}</ul>
      </section>
    </div>
  );
}

/* ---------- Ure-kategorier (/ure/<kategori>) ---------- */

export const watchCategoryParams = () => watchCategories.map((c) => ({ kategori: c.slug }));

export function watchCategoryMeta(slug: string, en: boolean): Metadata {
  const c = getWatchCategory(slug);
  if (!c) return {};
  return en
    ? { title: `${tr(c.title, true)} in Aarhus`, description: `${tr(c.intro, true)} See them at Knud Pedersen on Skt. Clemens Torv in Aarhus.`, alternates: altFor(`/ure/${c.slug}`, true) }
    : { title: `${c.title} i Aarhus`, description: `${c.intro} Se dem hos Knud Pedersen på Skt. Clemens Torv i Aarhus.`, alternates: altFor(`/ure/${c.slug}`, false) };
}

export function WatchCategoryView({ slug, en = false }: { slug: string; en?: boolean }) {
  const c = getWatchCategory(slug)!;
  const T = (da: string, e: string) => (en ? e : da);
  const list = models.filter(c.filter);
  return (
    <>
      <div className="container"><Breadcrumbs en={en} items={[{ name: T("Ure", "Watches"), href: L("/ure", en) }, { name: tr(c.label, en), href: L(`/ure/${c.slug}`, en) }]} /></div>
      <section className="container page-head">
        <span className="label">{T("Ure", "Watches")}</span>
        <h1>{tr(c.title, en)}</h1>
        <p className="lead">{tr(c.intro, en)} {T(`${list.length} ure. Vejledende priser.`, `${list.length} watches. Recommended retail prices.`)}</p>
        <nav className="subcats" aria-label={T("Kategorier", "Categories")}><ul>
          <li><Link href={L("/ure", en)}>{T("Alle ure", "All watches")}</Link></li>
          {watchCategories.map((x) => <li key={x.slug}><Link href={L(`/ure/${x.slug}`, en)} aria-current={x.slug === c.slug ? "page" : undefined}>{tr(x.label, en)}</Link></li>)}
        </ul></nav>
      </section>
      <section className="container" style={{ paddingBottom: 120 }}>
        <Catalog key={c.slug} items={toItems(list)} bandOrder={priceBands.map((b) => b.label)} />
      </section>
    </>
  );
}
