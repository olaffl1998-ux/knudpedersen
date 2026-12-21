"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { HeartButton } from "./Wishlist";
import { CompareBar, CompareButton } from "./Compare";
import { useEn } from "@/lib/useEn";

export type Variant = {
  key: string; href: string; ref: string; image?: string; price: string; size?: string;
  strap: string; specs: [string, string][];
  /** Kort beskrivelse bygget af urets egne data (kasse, størrelse, urværk, vandtæthed) */
  desc?: string;
  /** Flere billeder af samme udførelse, når butikken har dem. Galleriet vises kun ved mere end ét billede */
  gallery?: string[];
};

/** Forstørrelse i et modalt vindue: klik for at zoome ind, flyt musen eller fingeren for at se detaljer, Esc lukker */
function Zoom({ src, alt, open, onClose, en }: { src: string; alt: string; open: boolean; onClose: () => void; en: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [z, setZ] = useState(false);
  const [o, setO] = useState("50% 50%");
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) { d.showModal(); setZ(false); }
    if (!open && d.open) d.close();
  }, [open]);
  const at = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setO(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
  };
  return (
    <dialog ref={ref} className="zoom" aria-label={alt} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <button type="button" className="zoom__close" onClick={onClose} aria-label={en ? "Close" : "Luk"}>×</button>
      <button type="button" className={`zoom__stage${z ? " is-z" : ""}`} aria-label={z ? (en ? "Zoom out" : "Zoom ud") : (en ? "Zoom in" : "Zoom ind")}
        onClick={(e) => { at(e as unknown as React.PointerEvent<HTMLElement>); setZ(!z); }} onPointerMove={(e) => { if (z) at(e); }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} width={1000} height={1000} style={{ transformOrigin: o }} />
      </button>
      <p className="zoom__hint">{en ? "Click the image to zoom in and out." : "Klik på billedet for at zoome ind og ud."}</p>
    </dialog>
  );
}

/**
 * Produktvisning med rigtige varianter: samme ur på andre remme/lænker eller med anden urskive.
 * Hver variant er et rigtigt produkt med eget billede, eget referencenummer og egen pris.
 */
export default function WatchDetail({ brand, brandSlug, name, variants, initial, phone, phoneE164, street }: {
  brand: string; brandSlug: string; name: string; variants: Variant[]; initial: number; phone: string; phoneE164: string; street: string;
}) {
  const [sel, setSel] = useState(initial);
  const [shot, setShot] = useState(0);
  const [zoom, setZoom] = useState(false);
  const en = useEn();
  const T = (da: string, e: string) => (en ? e : da);
  const v = variants[sel];
  const subject = `${brand} ${name} ${v.ref}`;
  const gallery = v.gallery && v.gallery.length > 1 ? v.gallery : null;
  const big = gallery ? gallery[Math.min(shot, gallery.length - 1)] : v.image;
  const alt = `${brand} ${name}, reference ${v.ref}`;
  useEffect(() => setShot(0), [sel]);

  // Adressen følger den valgte variant, så den kan deles og bogmærkes
  useEffect(() => {
    if (window.location.pathname !== v.href) { window.history.replaceState(window.history.state, "", v.href); window.dispatchEvent(new Event("kp-url")); }
  }, [v.href]);

  return (
    <section className="container pdp">
      <div>
        <div className="pdp__media pdp__media--fade">
          {gallery
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={big} alt={alt} className="is-on" loading="eager" width={1000} height={1000} />
            : variants.map((x, i) => x.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={x.key} src={x.image} alt={i === sel ? `${brand} ${name}, reference ${x.ref}` : ""} aria-hidden={i !== sel} className={i === sel ? "is-on" : ""} loading={i === initial ? "eager" : "lazy"} width={1000} height={1000} />
            ))}
          {big && (
            <button type="button" className="pdp__zoom" onClick={() => setZoom(true)} aria-label={T("Forstør billedet", "Enlarge the image")}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6" stroke="currentColor" strokeWidth="1.5" /></svg>
            </button>
          )}
        </div>
        {gallery && (
          <ul className="pdp__thumbs" aria-label={T("Billeder", "Images")}>
            {gallery.map((g, i) => (
              <li key={g}><button type="button" aria-current={i === shot || undefined} aria-label={`${T("Billede", "Image")} ${i + 1}`} onClick={() => setShot(i)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g} alt="" loading="lazy" />
              </button></li>
            ))}
          </ul>
        )}
        {big && <Zoom src={big} alt={alt} open={zoom} onClose={() => setZoom(false)} en={en} />}
        {variants.length > 1 && (
          <div className="variants" role="radiogroup" aria-label={T("Vælg rem, lænke eller udførelse", "Choose strap, bracelet or version")}>
            <p className="variants__head"><span>{T("Vælg rem, lænke eller udførelse", "Choose strap, bracelet or version")}</span><b>{v.strap}</b></p>
            <ul>
              {variants.map((x, i) => (
                <li key={x.key}>
                  <button type="button" role="radio" aria-checked={i === sel} className={i === sel ? "is-on" : ""} onClick={() => setSel(i)} title={`${x.strap} · ${x.ref}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {x.image && <img src={x.image} alt="" loading="eager" />}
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
        {v.desc && <p className="pdp__desc">{v.desc}</p>}
        <p className="pdp__price" aria-live="polite"><small>{T("Vejledende udsalgspris", "Recommended retail price")}</small><span key={v.key} className="pdp__price-val">{v.price}</span></p>
        <div className="btn-row">
          <Link className="btn" href={`${en ? "/en/book" : "/book-tid"}?emne=${encodeURIComponent(subject)}&maerke=${brandSlug}`}>{T("Book tid og prøv uret", "Book an appointment to try it on")}</Link>
          <a className="btn btn--outline" href={`tel:${phoneE164}`}>{T(`Ring ${phone}`, `Call +45 ${phone}`)}</a>
          <span className="pdp__save"><HeartButton key={v.key} id={`ur:${v.key}`} label={subject} /></span>
        </div>
        <p className="pdp__ask"><Link className="link-arrow" href={`${en ? "/en/visit" : "/kontakt"}?emne=${encodeURIComponent(`${brand} ${name}, ref. ${v.ref}`)}&formaal=lager#${en ? "message" : "besked"}`}>{T("Spørg, om uret er i butikken", "Ask if the watch is in the store")}</Link></p>
        <p className="pdp__cmp"><CompareButton key={v.key} id={v.key} label={subject} big /></p>
        <CompareBar />
        <p className="notice">{en ? `The watch cannot be bought online. The price applies to the watch as shown${variants.length > 1 ? " in the selected version" : ""}. Book an appointment and we will have it ready for you in the store on ${street}.` : `Uret kan ikke købes online. Prisen gælder uret som vist${variants.length > 1 ? " i den valgte udførelse" : ""}. Book en tid, så har vi det klar til dig i butikken på ${street}.`}</p>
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
