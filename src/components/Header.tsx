"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { enPathOf } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { mainNav, business, ROLEX_CLOCK_KEY, rolexClockSrc } from "@/lib/site";
import { PENS_DA, pensLive } from "@/data/pens";
import { rolexAssets } from "@/data/rolexAssets";
import { harNyheder } from "@/data/indhold";
import { todayText } from "./OpeningToday";
import { SearchIcon, HeartIcon } from "./Icons";
import { WishlistCount } from "./Wishlist";
import { CompareLink } from "./Compare";
import Logo from "@/components/Logo";
import MegaMenu, { Fliser, SMYKKE_FLISER, SMYKKE_MAERKER, URE, URMAERKER } from "./MegaMenu";

/** Rolex-uret leveres af Rolex (iframe med API-nøgle) og linker til Udforsk Rolex. Indtil nøglen er sat vises en pladsholder. */
function RolexClock() {
  return ROLEX_CLOCK_KEY ? (
    <Link href="/rolex/discover" aria-label="Rolex hos Knud Pedersen" style={{ position: "relative", display: "block" }}>
      <iframe className="rolex-clock" title="Rolex-ur" src={rolexClockSrc()} scrolling="no" style={{ pointerEvents: "none" }} />
    </Link>
  ) : (
    <Link className="rolex-clock-slot" href="/rolex/discover" aria-label="Officiel Rolex-forhandler, Udforsk Rolex">
      {/* [Rolex-ur fra Rolex vises her, når API-nøglen er leveret] */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={rolexAssets.plaque} alt="Officiel Rolex-forhandler" width={120} height={60} />
    </Link>
  );
}

export default function Header() {
  const path = usePathname() || "/";
  const [mega, setMega] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [today, setToday] = useState("");
  const [here, setHere] = useState({ p: "", q: "" });
  const ref = useRef<HTMLElement>(null);
  // Menuen lukker først efter et øjeblik, så man kan nå at føre musen ned i den
  const timer = useRef<number | undefined>(undefined);
  const openMega = (id: string) => { window.clearTimeout(timer.current); setMega(id); };
  const closeSoon = () => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setMega(null), 150); };

  useEffect(() => { setMega(null); setMenu(false); setHere({ p: window.location.pathname, q: window.location.search }); }, [path]);
  // Filtre i adressen (kataloget skriver dem med replaceState) følger med i sprogknappen
  useEffect(() => { const f = () => setHere({ p: window.location.pathname, q: window.location.search }); window.addEventListener("kp-url", f); return () => window.removeEventListener("kp-url", f); }, []);
  // Sprogknappen fører til samme side på engelsk, inkl. filtre i adressen
  const cur = here.p || path;
  const enHref = (enPathOf(cur) ?? "/en") + (enPathOf(cur) ? here.q : "");
  useEffect(() => {
    setToday(todayText());
    let last = window.scrollY;
    // Headeren glider væk, når man scroller ned, og kommer igen, så snart man scroller op
    const on = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      if (Math.abs(y - last) > 6) { setHidden(y > 520 && y > last); last = y; }
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    if (!mega) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setMega(null); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [mega]);
  useEffect(() => {
    if (!mega) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { (document.querySelector(`[aria-controls="mega-${mega}"]`) as HTMLElement | null)?.focus(); setMega(null); } };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [mega]);
  useEffect(() => { document.body.style.overflow = menu ? "hidden" : ""; }, [menu]);

  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <>
      <div className="topbar">
        <div className="container">
          <span className={`topbar__open${today.startsWith("Åbent") ? "" : " is-closed"}`} suppressHydrationWarning>{today || "Åbningstider"}</span>
          <span className="topbar__info">
            <a className="topbar__addr" href="/kontakt">{business.street}, {business.postalCode} {business.city}</a>
            <a href={`tel:${business.phoneE164}`}>Tlf. {business.phone}</a>
          </span>
        </div>
      </div>
      <div className={`mega-scrim${mega ? " is-on" : ""}`} aria-hidden="true" onMouseEnter={() => setMega(null)} />
      <header ref={ref} className={`site-header${scrolled ? " is-scrolled" : ""}${hidden && !mega && !menu ? " is-hidden" : ""}`}>
        <div className="container site-header__in">
          <button className="burger" type="button" aria-label="Åbn menu" aria-expanded={menu} onClick={() => setMenu(true)}><span /><span /><span /></button>
          <nav className="nav nav--desktop" aria-label="Hovedmenu">
            {mainNav.map((n) => !n.mega ? (
              <div key={n.key} className="nav__item">
                <Link className="nav__link" href={n.href} aria-current={active(n.href) || (n.key === "rolex" && path.startsWith("/rolex")) ? "page" : undefined} onMouseEnter={() => setMega(null)} onFocus={() => setMega(null)}>{n.label}</Link>
              </div>
            ) : (
              <div key={n.key} className={`nav__item${mega === n.mega ? " is-open" : ""}`} onMouseEnter={() => openMega(n.mega!)} onMouseLeave={closeSoon}>
                <Link className="nav__link" href={n.href} aria-haspopup="true" aria-expanded={mega === n.mega} aria-controls={`mega-${n.mega}`} aria-current={active(n.href) ? "page" : undefined} onFocus={() => openMega(n.mega!)}>{n.label}</Link>
                {mega === n.mega && <MegaMenu id={n.mega!} onValg={() => setMega(null)} onClose={() => { setMega(null); (document.querySelector(`[aria-controls="mega-${n.mega}"]`) as HTMLElement | null)?.focus(); }} />}
              </div>
            ))}
          </nav>
          <Link className="logo" href="/" aria-label="Knud Pedersen, til forsiden"><Logo tagline /></Link>
          <div className="head-actions">
            <span className="hide-m"><RolexClock /></span>
            <Link className="icon-btn" href="/soeg" aria-label="Søg"><SearchIcon /></Link>
            <CompareLink />
            <Link className="icon-btn" href="/oenskeliste" aria-label="Ønskeliste"><HeartIcon /><WishlistCount /></Link>
            <Link className="lang-switch" href={enHref} hrefLang="en" lang="en" aria-label="English version">EN</Link>
            <Link className="btn btn--sm hide-m" href="/book-tid">Book tid</Link>
          </div>
        </div>
      </header>
      {menu && (
        <div className="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu" onKeyDown={(e) => e.key === "Escape" && setMenu(false)} onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setMenu(false); }}>
          <div className="mobile-menu__top">
            <Link className="logo" href="/"><Logo /></Link>
            <button className="icon-btn" type="button" aria-label="Luk menu" onClick={() => setMenu(false)} autoFocus>✕</button>
          </div>
          <nav aria-label="Mobilmenu">
            <Link className="mm-wish" href="/oenskeliste"><HeartIcon /> Ønskeliste <WishlistCount /></Link>
            <Link href="/rolex/discover">Rolex</Link>
            <details><summary>Ure</summary><ul>{URE.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul></details>
            <details className="mm-smykker"><summary>Smykker</summary>
              <Fliser fliser={SMYKKE_FLISER} cls="mega-fliser--mobil" />
              <h3>Mærker</h3><ul>{SMYKKE_MAERKER.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul>
              <Link className="mega__alle" href="/smykker">Se alle smykker <span aria-hidden="true">→</span></Link>
            </details>
            <details><summary>Mærker</summary>
              <h3>Officiel forhandler</h3><ul><li><Link href="/rolex/discover">Rolex</Link></li><li><Link href="/maerker/tudor">Tudor</Link></li></ul>
              <h3>Ure</h3><ul>{URMAERKER.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul>
              <h3>Smykker</h3><ul>{SMYKKE_MAERKER.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul>
              {pensLive() && <><h3>Skriveredskaber</h3><Link href={PENS_DA}>Montblanc penne og tilbehør</Link></>}
            </details>
            <Link href="/service">Service &amp; reparation</Link>
            <Link href="/om-os">Om os</Link>
            {harNyheder() && <Link href="/nyheder">Nyheder</Link>}
            <Link href="/kontakt">Kontakt</Link>
            <Link href="/sammenlign">Sammenlign ure</Link>
            <Link href={enHref} hrefLang="en" lang="en">English</Link>
          </nav>
          <div className="mobile-menu__foot">
            <RolexClock />
            <Link className="btn" href="/book-tid">Book tid</Link>
            <a className="btn btn--outline" href={`tel:${business.phoneE164}`}>Ring {business.phone}</a>
            <p className="muted">{business.street}, {business.postalCode} {business.city}</p>
          </div>
        </div>
      )}
    </>
  );
}
