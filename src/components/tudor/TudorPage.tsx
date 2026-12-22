import Link from "next/link";
import Catalog from "@/components/Catalog";
import { Breadcrumbs } from "@/components/Seo";
import { byPrice as sortPrice, priceText } from "@/lib/site";
import { collectionSlug, getModelsForBrand, modelHref, priceBands } from "@/data/catalog";
import { tudorCentury, tudorDefaultTone, tudorFamilyCover, tudorFamilyText, tudorFamilyTone, tudorFeaturedRefs, tudorSlides, tudorStyles } from "@/data/tudor";
import { business, formatPrice } from "@/lib/site";
import { toItems } from "@/lib/watchItems";
import { TudorHero, TudorRail, TudorVideoEl } from "./TudorClient";
import { L, tr } from "@/lib/i18n";

/** Tudors overskrifter: en kraftig, smal grotesk (Archivo) som erstatning for Tudors egen skrift */
const FONT = "/fonts/archivo-wdth-wght-75-100-600-900.css";

const Arrow = () => <svg className="td-arrow" viewBox="0 0 22 10" width="22" height="10" aria-hidden="true"><path d="M0 5h8M14 5h8M11 1.5L14.5 5 11 8.5 7.5 5z" fill="none" stroke="currentColor" strokeWidth="1.2" /></svg>;

const byPriceUp = sortPrice(1);

// Godkendes mod Tudors Retailer Guidelines før lancering (spørg jeres Tudor-kontakt): billeder, video, skrift og layout.
export default function TudorPage({ en = false }: { en?: boolean }) {
  const T = (da: string, e: string) => (en ? e : da);
  const base = en ? "/en/watches" : "/maerker";
  const book = `${en ? "/en/book" : "/book-tid"}?maerke=tudor`;
  const list = getModelsForBrand("tudor");
  const withImg = list.filter((m) => m.image);
  const families = Array.from(new Set(withImg.map((m) => m.collection).filter(Boolean))) as string[];
  // Udvalgte: valgt i hånden (tudorFeaturedRefs), ikke efter pris
  const byPrice = [...withImg].sort((a, b) => b.price - a.price);
  const byRef = (r: string) => withImg.find((m) => m.ref === r);
  const picked = tudorFeaturedRefs.map(byRef).filter(Boolean) as typeof withImg;
  const featured = picked.length >= 4 ? picked : byPrice.slice(0, 8);
  return (
    <div className="td">
      <link rel="stylesheet" href={FONT} />
      <div className="container td-crumbs"><Breadcrumbs en={en} items={[{ name: T("Mærker", "Watches"), href: base }, { name: "Tudor", href: `${base}/tudor` }]} /></div>
      <div hidden dangerouslySetInnerHTML={{ __html: "<!-- Godkendes mod Tudor Retailer Guidelines før lancering -->" }} />
      <TudorHero slides={tudorSlides} />

      <section className="td-new" id="udvalgte">
        <div className="td-new__head">
          <h1 className="td-eyebrow td-eyebrow--dark">{T("Tudor-ure i Aarhus · Officiel Tudor-forhandler", "Tudor watches in Aarhus · Official Tudor retailer")}</h1>
          <h2 className="td-h2">{T("Udvalgte Tudor-ure 2026", "Selected Tudor watches 2026")}</h2>
          <a className="td-link" href="#alle-ure"><Arrow />{T(`Se alle ${list.length} Tudor-ure`, `See all ${list.length} Tudor watches`)}</a>
        </div>
        <TudorRail label={T("Udvalgte Tudor-ure", "Selected Tudor watches")}>
          {featured.map((m, k) => (
            <li key={m.slug}>
              <Link className="td-feat" href={L(modelHref(m), en)} style={{ background: tudorFamilyTone[m.collection ?? ""] ?? tudorDefaultTone }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.image} alt={`Tudor ${m.name}, ${m.ref}`} loading={k < 4 ? "eager" : "lazy"} />
                <span className="td-feat__text">
                  <strong>Tudor {m.name}</strong>
                  <span>{m.size}{m.size && " · "}{priceText(m.price, en)}</span>
                  <em><Arrow />{T("Se uret", "See the watch")}</em>
                </span>
              </Link>
            </li>
          ))}
        </TudorRail>
      </section>

      <section className="td-fam">
        <div className="container">
          <h2 className="td-h2">{T("Tudor-ure", "Tudor watches")}</h2>
          <a className="td-link" href="#alle-ure"><Arrow />{T("Udforsk hele kollektionen", "Explore the whole collection")}</a>
        </div>
        <TudorRail label={T("Tudors kollektioner", "Tudor collections")}>
          {families.map((f) => {
            const g = byPrice.filter((m) => m.collection === f);
            const cover = (tudorFamilyCover[f] && byRef(tudorFamilyCover[f])) || [...g].sort(byPriceUp)[0];
            return (
              <li key={f}>
                <Link className="td-famcard" href={`${base}/tudor/${collectionSlug(f)}`}>
                  <span className={`td-famcard__top${f === "1926" ? " is-light" : ""}`} style={{ background: tudorFamilyTone[f] ?? tudorDefaultTone }}>
                    <strong>Tudor {f}</strong>
                    <span><Arrow />{tr(tudorFamilyText[f], en) || T("Oplev kollektionen", "Discover the collection")}</span>
                  </span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={cover.image} alt={`Tudor ${f}`} loading="lazy" />
                  <em>{T("Se urene", "See the watches")} ({g.length})</em>
                </Link>
              </li>
            );
          })}
        </TudorRail>
      </section>

      <section className="td-banner">
        <TudorVideoEl v={tudorCentury.video} lazy />
        <div className="td-banner__shade" />
        <div className="td-banner__text">
          <p className="td-eyebrow">{tr(tudorCentury.eyebrow, en)}</p>
          <h2 className="td-h1">{tr(tudorCentury.title, en)}</h2>
          <a className="td-link td-link--light" href={en ? "https://www.tudorwatch.com/en" : tudorCentury.cta.href} target="_blank" rel="noopener"><Arrow />{tr(tudorCentury.cta.label, en)}</a>
        </div>
      </section>

      <section className="td-styles">
        {tudorStyles.map((s) => (
          <Link key={s.key} className="td-style" href={L(s.href, en)}>
            {"video" in s
              ? <TudorVideoEl v={s.video} lazy />
              // eslint-disable-next-line @next/next/no-img-element
              : <img src={s.image} alt="" loading="lazy" />}
            <span className="td-style__text">
              <span className="td-eyebrow">{tr(s.eyebrow, en)}</span>
              <strong className="td-h3">{tr(s.title, en)}</strong>
              <em><Arrow />{T("Se urene", "See the watches")}</em>
            </span>
          </Link>
        ))}
      </section>

      <section className="section" id="alle-ure">
        <div className="container">
          <div className="section-head">
            <div><p className="td-eyebrow td-eyebrow--dark">{T("Udvalget i butikken", "In the store")}</p><h2 className="td-h2">{T("Alle Tudor-ure", "All Tudor watches")}</h2></div>
            <Link className="td-pill td-pill--red" href={book}>{T("Book en tid", "Book an appointment")}</Link>
          </div>
          <Catalog items={toItems(list)} bandOrder={priceBands.map((x) => x.label)} />
        </div>
      </section>

      <section className="td-retailer">
        <div className="container">
          <p className="td-eyebrow td-eyebrow--dark">{T("Officiel Tudor-forhandler", "Official Tudor retailer")}</p>
          <h2 className="td-h2">{T("Tudor hos Knud Pedersen", "Tudor at Knud Pedersen")}</h2>
          <p>{T(`Se og prøv Tudor-urene i butikken på ${business.street} i Aarhus. Alle Tudor-ure leveres med Tudors femårige garanti, som kan overdrages.`, `See and try on Tudor watches in our store on ${business.street} in Aarhus. All Tudor watches come with Tudor's transferable five-year warranty.`)}</p>
          <p className="td-retailer__btns">
            <Link className="td-pill td-pill--red" href={book}>{T("Book en tid", "Book an appointment")}</Link>
            <a className="td-pill td-pill--line" href={`tel:${business.phoneE164}`}>{T(`Ring ${business.phone}`, `Call +45 ${business.phone}`)}</a>
          </p>
        </div>
      </section>
    </div>
  );
}
