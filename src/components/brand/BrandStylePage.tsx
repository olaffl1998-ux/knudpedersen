import Link from "next/link";
import Catalog from "@/components/Catalog";
import { Breadcrumbs } from "@/components/Seo";
import { collectionSlug, getModelsForBrand, modelHref, priceBands, type Brand } from "@/data/catalog";
import type { BrandMediaBlock, BrandStyle } from "@/data/brandStyles";
import { business, formatPrice, priceText, thumb } from "@/lib/site";
import { toItems } from "@/lib/watchItems";
import { TudorRail, TudorVideoEl } from "@/components/tudor/TudorClient";
import { L, tr } from "@/lib/i18n";
import { PENS_DA, pensLive, penHref, penName, pens } from "@/data/pens";

/** Billede eller film fra mærket. Toppen hentes med det samme, resten når man nærmer sig */
export function Media({ m, top }: { m: BrandMediaBlock; top?: boolean }) {
  if (m.video) return <TudorVideoEl v={m.video} lazy={!top} />;
  if (!m.image) return null;
  return (
    <picture>
      {m.imageMobile && <source media="(max-width: 700px)" srcSet={m.imageMobile} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={m.image} alt="" loading="eager" fetchPriority={top ? "high" : undefined} />
    </picture>
  );
}

export function Cta({ c, cls = "bs-btn", en }: { c?: { label: string; href: string }; cls?: string; en?: boolean }) {
  if (!c) return null;
  return c.href.startsWith("#") ? <a className={cls} href={c.href}>{tr(c.label, en)}</a> : <Link className={cls} href={L(c.href, en)}>{tr(c.label, en)}</Link>;
}

export default function BrandStylePage({ b, s, en = false }: { b: Brand; s: BrandStyle; en?: boolean }) {
  const T = (da: string, e: string) => (en ? e : da);
  const book = `${en ? "/en/book" : "/book-tid"}?maerke=${b.slug}`;
  const base = en ? "/en/watches" : "/maerker";
  const list = getModelsForBrand(b.slug);
  const withImg = list.filter((m) => m.image);
  const byPrice = [...withImg].sort((a, c) => c.price - a.price);
  const collections = Array.from(new Set(withImg.map((m) => m.collection).filter(Boolean))) as string[];
  // Udvalgte: det dyreste ur fra hver kollektion først, derefter de næste
  const featured = [...collections.map((f) => byPrice.find((m) => m.collection === f)!), ...byPrice].filter((m, i, a) => a.indexOf(m) === i).slice(0, 10);
  // Dansk genitiv: "Oris' kollektioner", "Omegas kollektioner"
  const gen = en ? `${b.name}'s` : /[sxz]$/i.test(b.name) ? `${b.name}'` : `${b.name}s`;
  const ure = (n: number) => T(`${n} ${n === 1 ? "ur" : "ure"}`, `${n} ${n === 1 ? "watch" : "watches"}`);
  const colCard = (c: string) => {
    const g = byPrice.filter((m) => m.collection === c);
    return { g, href: `${base}/${b.slug}/${collectionSlug(c)}`, img: s.collectionImages?.[c] ?? g[0]?.image, own: !!s.collectionImages?.[c] };
  };
  return (
    <div className={`bs bs--${b.slug}`}>
      <link rel="stylesheet" href={s.font} />

      <section className={`bs-hero bs-hero--${s.heroLayout}`}>
        <div className={`bs-hero__media${!s.hero.image && !s.hero.video ? " is-pack" : ""}`}><Media m={!s.hero.image && !s.hero.video ? { ...s.hero, image: byPrice[0]?.image } : s.hero} top /></div>
        <div className="bs-hero__text">
          <p className="bs-eyebrow">{tr(s.hero.eyebrow, en)}</p>
          <h1 className="bs-h1">{tr(s.hero.title, en)}</h1>
          {s.hero.text && <p className="bs-lead">{tr(s.hero.text, en)}</p>}
          <Cta c={s.hero.cta} en={en} />
        </div>
      </section>
      <div className="container"><Breadcrumbs en={en} items={[{ name: T("Mærker", "Watches"), href: base }, { name: b.name, href: `${base}/${b.slug}` }]} /></div>

      <section className="bs-intro">
        <p className="bs-eyebrow bs-eyebrow--dark">{T(`Autoriseret ${b.name}-forhandler i Aarhus`, `Authorised ${b.name} retailer in Aarhus`)}</p>
        <p className="bs-intro__text">{tr(b.intro, en)}</p>
      </section>

      {featured.length > 1 && (
        <section className="bs-feat" id="udvalgte">
          <div className="bs-head">
            <h2 className="bs-h2">{T(s.featuredTitle, `Selected ${b.name} watches`)}</h2>
            <a className="bs-link" href="#alle-ure">{T(`Se alle ${list.length} ure`, `See all ${list.length} watches`)}</a>
          </div>
          <TudorRail label={T(s.featuredTitle, `Selected ${b.name} watches`)}>
            {featured.map((m) => (
              <li key={m.slug}>
                <Link className="bs-card" href={L(modelHref(m), en)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <span className="bs-card__img"><img src={thumb(m.image ?? "")} alt={`${b.name} ${m.name}, ${m.ref}`} loading="lazy" /></span>
                  <span className="bs-card__text">
                    {m.collection && m.collection !== m.name && <small>{m.collection}</small>}
                    <strong>{m.name}{m.name === m.collection && ` ${m.ref}`}</strong>
                    <span>{m.size}{m.size && " · "}{priceText(m.price, en)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </TudorRail>
        </section>
      )}

      {collections.length > 1 && (
        <section className={`bs-cols bs-cols--${s.collections}`}>
          <div className="bs-head"><h2 className="bs-h2">{T(`${gen} kollektioner`, `${gen} collections`)}</h2></div>
          {s.collections === "rail" ? (
            <TudorRail label={T(`${gen} kollektioner`, `${gen} collections`)}>
              {collections.map((c) => { const x = colCard(c); return (
                <li key={c}><Link className="bs-col" href={x.href}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <span className={`bs-col__img${x.own ? " is-photo" : ""}`}><img src={x.img} alt="" loading="lazy" /></span>
                  <strong>{c}</strong>
                  <span>{s.collectionText?.[c] ? tr(s.collectionText[c], en) : ure(x.g.length)}</span>
                </Link></li>
              ); })}
            </TudorRail>
          ) : s.collections === "rows" ? (
            <div className="bs-rows">
              {collections.map((c, i) => { const x = colCard(c); return (
                <Link key={c} className={`bs-row${i % 2 ? " is-rev" : ""}`} href={x.href}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <span className={`bs-row__img${x.own ? " is-photo" : ""}`}><img src={x.img} alt="" loading="lazy" /></span>
                  <span className="bs-row__text">
                    <h3 className="bs-h3">{c}</h3>
                    {s.collectionText?.[c] && <p>{tr(s.collectionText[c], en)}</p>}
                    <em className="bs-link">{T("Se", "See")} {ure(x.g.length)}</em>
                  </span>
                </Link>
              ); })}
            </div>
          ) : (
            <ul className="bs-tiles">
              {collections.map((c) => { const x = colCard(c); return (
                <li key={c}><Link className="bs-tile" href={x.href}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <span className={`bs-tile__img${x.own ? " is-photo" : ""}`}><img src={x.img} alt="" loading="lazy" /></span>
                  <span className="bs-tile__text">
                    <strong>{c}</strong>
                    <span>{s.collectionText?.[c] ? tr(s.collectionText[c], en) : ure(x.g.length)}</span>
                    <em className="bs-link">{T("Udforsk", "Explore")}</em>
                  </span>
                </Link></li>
              ); })}
            </ul>
          )}
        </section>
      )}

      {b.slug === "montblanc" && pensLive() && (
        <section className="bs-feat" id="penne">
          <div className="bs-head">
            <h2 className="bs-h2">{T("Penne og tilbehør", "Pens and accessories")}</h2>
            <Link className="bs-link" href={L(PENS_DA, en)}>{T(`Se alle ${pens.length} varer`, `See all ${pens.length} items`)}</Link>
          </div>
          <TudorRail label={T("Penne og tilbehør", "Pens and accessories")}>
            {pens.slice(0, 10).map((p) => (
              <li key={p.slug}>
                <Link className="bs-card" href={L(penHref(p), en)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <span className="bs-card__img"><img src={thumb(p.image ?? "")} alt={`Montblanc ${penName(p, en)}, ${p.ref}`} loading="lazy" /></span>
                  <span className="bs-card__text">
                    <strong>{penName(p, en)}</strong>
                    <span>{p.ref}{p.price ? ` · ${formatPrice(p.price)}` : ""}</span>
                  </span>
                </Link>
              </li>
            ))}
          </TudorRail>
        </section>
      )}

      {s.banner && (
        <section className={`bs-banner bs-banner--${s.banner.align ?? "l"}`}>
          <div className="bs-banner__media"><Media m={s.banner} /></div>
          <div className="bs-banner__text">
            <p className="bs-eyebrow">{tr(s.banner.eyebrow, en)}</p>
            <h2 className="bs-h2">{tr(s.banner.title, en)}</h2>
            {s.banner.text && <p className="bs-lead">{tr(s.banner.text, en)}</p>}
            <Cta c={s.banner.cta} cls="bs-btn bs-btn--light" en={en} />
          </div>
        </section>
      )}

      {s.quote && <section className="bs-quote"><p>{s.quote}</p></section>}

      {list.length > 0 && (
      <section className="section bs-all" id="alle-ure">
        <div className="container">
          <div className="section-head">
            <div><p className="bs-eyebrow bs-eyebrow--dark">{T("Udvalget i butikken", "In the store")}</p><h2 className="bs-h2">{T(`Alle ${b.name}-ure`, `All ${b.name} watches`)}</h2></div>
            <Link className="bs-btn" href={book}>{T("Book en tid", "Book an appointment")}</Link>
          </div>
          <Catalog items={toItems(list)} bandOrder={priceBands.map((x) => x.label)} />
        </div>
      </section>
      )}

      <section className="bs-retailer">
        <div className="container">
          <p className="bs-eyebrow bs-eyebrow--dark">{T("Autoriseret forhandler", "Authorised retailer")}</p>
          <h2 className="bs-h2">{T(`${b.name} hos Knud Pedersen`, `${b.name} at Knud Pedersen`)}</h2>
          <p>{T(`Se og prøv ${b.name}-urene i butikken på ${business.street} i Aarhus. Alle ure leveres med ${gen} internationale garanti.`, `See and try on ${b.name} watches in our store on ${business.street} in Aarhus. All watches come with ${gen} international warranty.`)}</p>
          <p className="bs-retailer__btns">
            <Link className="bs-btn" href={book}>{T("Book en tid", "Book an appointment")}</Link>
            <a className="bs-btn bs-btn--line" href={`tel:${business.phoneE164}`}>{T(`Ring ${business.phone}`, `Call +45 ${business.phone}`)}</a>
          </p>
        </div>
      </section>
    </div>
  );
}
