import Link from "next/link";
import { Breadcrumbs } from "@/components/Seo";
import PieceCard from "@/components/PieceCard";
import JewelleryFilter from "@/components/JewelleryFilter";
import { pieceHref, pieceTypes, piecesFor, type JewelleryBrand } from "@/data/jewellery";
import type { JewelleryStyle } from "@/data/brandStyles";
import { business, formatPrice, thumb } from "@/lib/site";
import { TudorRail } from "@/components/tudor/TudorClient";
import { Cta, Media } from "./BrandStylePage";
import { L, tr, trName } from "@/lib/i18n";

const anchor = (t: string) => `t-${t.toLowerCase().replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa")}`;

/** Smykkemærkernes sider i mærkets egen stil (samme byggesten som ursiderne) */
export default function JewelleryStylePage({ b, s, en = false }: { b: JewelleryBrand; s: JewelleryStyle; en?: boolean }) {
  const T = (da: string, e: string) => (en ? e : da);
  const base = en ? "/en/jewellery" : "/smykker";
  const book = en ? "/en/book?formaal=smykker" : "/book-tid?formaal=smykker";
  const priceOr = (n: number) => (n ? formatPrice(n) : T("Pris på forespørgsel", "Price on request"));
  const n2 = (n: number) => T(`${n} ${n === 1 ? "smykke" : "smykker"}`, `${n} ${n === 1 ? "piece" : "pieces"}`);
  const list = piecesFor(b.slug);
  const withImg = list.filter((p) => p.image);
  const types = pieceTypes.filter((t) => list.some((p) => p.type === t));
  const byPrice = [...withImg].sort((a, c) => c.price - a.price);
  // Udvalgte: det dyreste smykke af hver type først, derefter de næste
  const featured = [...types.map((t) => byPrice.find((p) => p.type === t)).filter(Boolean), ...byPrice].filter((p, i, a) => a.indexOf(p) === i).slice(0, 10) as typeof byPrice;
  return (
    <div className={`bs bs--${b.slug} bs--smykker`}>
      <link rel="stylesheet" href={s.font} precedence="default" />

      <section className={`bs-hero bs-hero--${s.heroLayout}`}>
        <div className="bs-hero__media"><Media m={s.hero} top /></div>
        <div className="bs-hero__text">
          <p className="bs-eyebrow">{tr(s.hero.eyebrow, en)}</p>
          <h1 className="bs-h1">{tr(s.hero.title, en)}</h1>
          {s.hero.text && <p className="bs-lead">{tr(s.hero.text, en)}</p>}
          <Cta c={s.hero.cta} en={en} />
        </div>
      </section>
      <div className="container"><Breadcrumbs en={en} items={[{ name: T("Smykker", "Jewellery"), href: base }, { name: b.name, href: `${base}/${b.slug}` }]} /></div>

      <section className="bs-intro">
        <p className="bs-eyebrow bs-eyebrow--dark">{T(`${b.name} hos Knud Pedersen i Aarhus`, `${b.name} at Knud Pedersen in Aarhus`)}</p>
        <p className="bs-intro__text">{tr(b.intro, en)}</p>
        {b.website && <a className="bs-link" href={b.website} target="_blank" rel="noopener">{T(`Besøg ${b.name}s hjemmeside`, `Visit the ${b.name} website`)}</a>}
      </section>

      {featured.length > 1 && (
        <section className="bs-feat">
          <div className="bs-head">
            <h2 className="bs-h2">{T(s.featuredTitle, `Selected ${b.name} jewellery`)}</h2>
            <a className="bs-link" href="#alle-smykker">{T(`Se alle ${list.length} smykker`, `See all ${list.length} pieces`)}</a>
          </div>
          <TudorRail label={T(s.featuredTitle, `Selected ${b.name} jewellery`)}>
            {featured.map((p) => (
              <li key={p.slug}>
                <Link className="bs-card" href={L(pieceHref(p), en)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <span className="bs-card__img"><img src={thumb(p.image!)} alt={`${b.name} ${trName(p.name, en)}`} loading="lazy" /></span>
                  <span className="bs-card__text">
                    <small>{tr(p.type, en)}</small>
                    <strong>{trName(p.name, en)}</strong>
                    <span>{priceOr(p.price)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </TudorRail>
        </section>
      )}

      {types.length > 1 && (
        <section className="bs-cols bs-cols--tiles">
          <div className="bs-head"><h2 className="bs-h2">{T("Find dit smykke", "Find your piece")}</h2></div>
          <ul className="bs-tiles">
            {types.map((t) => {
              const g = byPrice.filter((p) => p.type === t);
              return (
                <li key={t}><a className="bs-tile" href={`#${anchor(t)}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <span className="bs-tile__img">{g[0] && <img src={thumb(g[0].image!)} alt="" loading="lazy" />}</span>
                  <span className="bs-tile__text">
                    <strong>{tr(t, en)}</strong>
                    <span>{n2(list.filter((p) => p.type === t).length)}</span>
                    <em className="bs-link">{T("Se dem", "See them")}</em>
                  </span>
                </a></li>
              );
            })}
          </ul>
        </section>
      )}

      {s.stories && (
        <section className="bs-stories">
          {s.stories.map((x) => (
            <article key={x.title} className="bs-story">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={x.image} alt="" loading="eager" />
              <div><h3 className="bs-h3">{x.title}</h3><p>{tr(x.text, en)}</p></div>
            </article>
          ))}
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

      {s.quote && <section className="bs-quote"><p>{tr(s.quote, en)}</p></section>}

      <section className="section bs-all" id="alle-smykker">
        <div className="container">
          <div className="section-head">
            <div><p className="bs-eyebrow bs-eyebrow--dark">{T("Udvalget i butikken", "In the store")}</p><h2 className="bs-h2">{T(`Alle ${b.name}-smykker`, `All ${b.name} jewellery`)}</h2></div>
            <Link className="bs-btn" href={book}>{T("Book en tid", "Book an appointment")}</Link>
          </div>
          <JewelleryFilter pieces={list}>
          {types.map((t) => (
            <section key={t} className="bs-type" id={anchor(t)} aria-labelledby={`${anchor(t)}-h`}>
              <h3 className="bs-h3" id={`${anchor(t)}-h`}>{tr(t, en)}</h3>
              <ul className="cards">{list.filter((p) => p.type === t).map((p) => <li key={p.slug}><PieceCard piece={p} /></li>)}</ul>
            </section>
          ))}
          </JewelleryFilter>
        </div>
      </section>

      <section className="bs-retailer">
        <div className="container">
          <p className="bs-eyebrow bs-eyebrow--dark">{T("Forhandler i Aarhus", "Retailer in Aarhus")}</p>
          <h2 className="bs-h2">{T(`${b.name} hos Knud Pedersen`, `${b.name} at Knud Pedersen`)}</h2>
          <p>{T(`Se og prøv smykkerne i butikken på ${business.street} i Aarhus. Man kan også bare komme forbi til en uforpligtende snak.`, `See and try on the jewellery in our store on ${business.street} in Aarhus. You are also welcome to just drop in for a chat.`)}</p>
          <p className="bs-retailer__btns">
            <Link className="bs-btn" href={book}>{T("Book en tid", "Book an appointment")}</Link>
            <a className="bs-btn bs-btn--line" href={`tel:${business.phoneE164}`}>{T(`Ring ${business.phone}`, `Call +45 ${business.phone}`)}</a>
          </p>
        </div>
      </section>
    </div>
  );
}
