"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { HeartButton } from "./Wishlist";
import { CompareBar, CompareButton } from "./Compare";
import ProductZoom from "./ProductZoom";
import { Thumbs, altText } from "./ProductMedia";
import ProductStatus from "./ProductStatus";
import type { Billede, Ekstra } from "@/data/katalog";
import { useEn } from "@/lib/useEn";
import { thumb } from "@/lib/site";

export type Variant = {
  key: string; href: string; ref: string; image?: string; price: string; size?: string;
  strap: string; specs: [string, string][];
  /** Kort beskrivelse bygget af urets egne data (kasse, størrelse, urværk, vandtæthed) */
  desc?: string;
  /** Flere billeder af samme udførelse, når butikken har dem. Galleriet vises kun ved mere end ét billede */
  gallery?: Billede[];
  text?: string; status?: Ekstra["status"]; onRequest?: boolean;
};

/**
 * Produktvisning med rigtige varianter: samme ur på andre remme/lænker eller med anden urskive.
 * Hver variant er et rigtigt produkt med eget billede, eget referencenummer og egen pris.
 */
export default function WatchDetail({ brand, brandSlug, name, variants, initial, phone, phoneE164, street }: {
  brand: string; brandSlug: string; name: string; variants: Variant[]; initial: number; phone: string; phoneE164: string; street: string;
}) {
  const [sel, setSel] = useState(initial);
  const [shot, setShot] = useState(0);
  const en = useEn();
  const T = (da: string, e: string) => (en ? e : da);
  const v = variants[sel];
  const subject = `${brand} ${name} ${v.ref}`;
  const gallery = v.gallery && v.gallery.length > 1 ? v.gallery : null;
  const pic = gallery?.[Math.min(shot, gallery.length - 1)] ?? v.gallery?.[0];
  const big = gallery ? pic!.src : v.image;
  const alt = altText(pic, `${brand} ${name}, reference ${v.ref}`, en);
  useEffect(() => setShot(0), [sel]);

  // Adressen følger den valgte variant, så den kan deles og bogmærkes
  useEffect(() => {
    if (window.location.pathname !== v.href && !window.location.pathname.startsWith("/admin")) { window.history.replaceState(window.history.state, "", v.href); window.dispatchEvent(new Event("kp-url")); }
  }, [v.href]);

  return (
    <section className="container pdp">
      <div>
        <div className="pdp__media pdp__media--fade">
          {gallery
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={big} alt={alt} className="is-on" loading="eager" />
            : variants.map((x, i) => x.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={x.key} src={x.image} alt={i === sel ? alt : ""} aria-hidden={i !== sel} className={i === sel ? "is-on" : ""} loading={i === initial ? "eager" : "lazy"} />
            ))}
          {big && <ProductZoom src={big} alt={alt} en={en} />}
        </div>
        {gallery && <Thumbs images={gallery} shot={shot} onPick={setShot} en={en} />}
        {variants.length > 1 && (
          <div className="variants" role="radiogroup" aria-label={T("Vælg rem, lænke eller udførelse", "Choose strap, bracelet or version")}>
            <p className="variants__head"><span>{T("Vælg rem, lænke eller udførelse", "Choose strap, bracelet or version")}</span><b>{v.strap}</b></p>
            <ul>
              {variants.map((x, i) => (
                <li key={x.key}>
                  <button type="button" role="radio" aria-checked={i === sel} className={i === sel ? "is-on" : ""} onClick={() => setSel(i)} title={`${x.strap} · ${x.ref}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {x.image && <img src={thumb(x.image)} alt="" loading="eager" />}
                    <span>{x.strap}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div>
        <span className="label">{brand}</span>
        <h1>{name}</h1>
        <p className="muted" aria-live="polite">Ref. {v.ref}{v.size && ` · ${v.size}`}</p>
        {(v.text || v.desc) && <p className="pdp__desc">{v.text || v.desc}</p>}
        <p className="pdp__price" aria-live="polite">{!v.onRequest && <small>{T("Vejledende udsalgspris", "Recommended retail price")}</small>}<span key={v.key} className="pdp__price-val">{v.price}</span></p>
        <ProductStatus status={v.status} en={en} />
        <div className="btn-row">
          <Link className="btn" href={`${en ? "/en/book" : "/book-tid"}?emne=${encodeURIComponent(subject)}&maerke=${brandSlug}`}>{T("Book tid og prøv uret", "Book an appointment to try it on")}</Link>
          <a className="btn btn--outline" href={`tel:${phoneE164}`}>{T(`Ring ${phone}`, `Call +45 ${phone}`)}</a>
          <span className="pdp__save"><HeartButton key={v.key} id={`ur:${v.key}`} label={subject} /></span>
        </div>
        <p className="pdp__ask"><Link className="link-arrow" href={`${en ? "/en/visit" : "/kontakt"}?emne=${encodeURIComponent(`${brand} ${name}, ref. ${v.ref}`)}&formaal=lager#${en ? "message" : "besked"}`}>{T("Spørg, om uret er i butikken", "Ask if the watch is in the store")}</Link></p>
        <p className="pdp__cmp"><CompareButton key={v.key} id={v.key} label={subject} big /></p>
        <CompareBar />
        <p className="notice">{en ? `The watch cannot be bought online. ${v.onRequest ? "" : `The price applies to the watch as shown${variants.length > 1 ? " in the selected version" : ""}. `}Book an appointment and we will have it ready for you in the store on ${street}.` : `Uret kan ikke købes online. ${v.onRequest ? "" : `Prisen gælder uret som vist${variants.length > 1 ? " i den valgte udførelse" : ""}. `}Book en tid, så har vi det klar til dig i butikken på ${street}.`}</p>
        <div className="accordion" style={{ marginTop: 24 }}>
          <details open>
            <summary>{T("Specifikationer", "Specifications")}</summary>
            <div><dl className="specs">{v.specs.map(([k, val]) => <div key={k}><dt>{k}</dt><dd>{val}</dd></div>)}</dl></div>
          </details>
          <details><summary>{T("Garanti og service", "Warranty and service")}</summary><div><p>{T("Alle nye ure leveres med producentens internationale garanti. Vores eget værksted servicerer uret efter producentens krav. Garantiperioden afhænger af mærket, og vi fortæller gerne mere i butikken.", "All new watches come with the manufacturer's international warranty. Our own workshop services the watch to the manufacturer's standards. The warranty period depends on the brand, and we are happy to tell you more in the store.")}</p></div></details>
          <details><summary>{T("Remme og lænker", "Straps and bracelets")}</summary><div><p>{en ? `${variants.length > 1 ? `Here you can see the ${name} in the versions we carry. Each version has its own reference number and price.` : "The watch is shown on the strap or bracelet it is supplied on."} Ask us about other straps from ${brand} when you visit.` : `${variants.length > 1 ? `Her kan du se ${name} i de udførelser, vi har hos os. Hver udførelse har sit eget referencenummer og sin egen pris.` : "Uret vises på den rem eller lænke, det leveres på."} Spørg os gerne om andre remme fra ${brand}, når du besøger os.`}</p></div></details>
        </div>
      </div>
    </section>
  );
}
