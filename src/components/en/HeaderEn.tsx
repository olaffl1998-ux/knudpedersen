"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { enNav } from "@/data/en";
import { business } from "@/lib/site";
import { daPathOf } from "@/lib/i18n";
import { openStatus } from "@/components/OpeningToday";
import { SearchIcon, HeartIcon } from "@/components/Icons";
import { WishlistCount } from "@/components/Wishlist";
import { CompareLink } from "@/components/Compare";
import Logo from "@/components/Logo";
import { PENS_EN, pensLive } from "@/data/pens";
import { harNyheder } from "@/data/indhold";

/** Pens (Montblanc) ligger efter Jewellery og vises kun, når der er varer */
const navItems = (): { href: string; label: string }[] => enNav.flatMap((n) => (n.href === "/en/jewellery" && pensLive() ? [n, { href: PENS_EN, label: "Pens" }] : n.href === "/en/about" && harNyheder() ? [n, { href: "/en/news", label: "News" }] : [n]));

/** Menuen på de engelske sider */
export default function HeaderEn() {
  const path = usePathname() || "/en";
  const nav = navItems();
  const [menu, setMenu] = useState(false);
  const [today, setToday] = useState<{ open: boolean; text: string } | null>(null);
  const [here, setHere] = useState({ p: "", q: "" });
  // Sprogknappen fører til samme side på dansk, inkl. filtre i adressen
  const da = daPathOf(here.p || path) + here.q;
  useEffect(() => { setMenu(false); setHere({ p: window.location.pathname, q: window.location.search }); }, [path]);
  // Filtre i adressen (kataloget skriver dem med replaceState) følger med i sprogknappen
  useEffect(() => { const f = () => setHere({ p: window.location.pathname, q: window.location.search }); window.addEventListener("kp-url", f); return () => window.removeEventListener("kp-url", f); }, []);
  useEffect(() => { const t = () => setToday(openStatus(new Date(), true)); t(); const i = setInterval(t, 60_000); return () => clearInterval(i); }, []);
  useEffect(() => { document.body.style.overflow = menu ? "hidden" : ""; }, [menu]);
  return (
    <>
      <div className="topbar">
        <div className="container">
          <span className={`topbar__open${today && !today.open ? " is-closed" : ""}`} suppressHydrationWarning>{today?.text ?? "Opening hours"}</span>
          <span className="topbar__info">
            <a className="topbar__addr" href="/en/visit">{business.street}, {business.postalCode} {business.city}</a>
            <a href={`tel:${business.phoneE164}`}>+45 {business.phone}</a>
          </span>
        </div>
      </div>
      <header className="site-header">
      <div className="container site-header__in">
        <button className="burger" type="button" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(true)}><span /><span /><span /></button>
        <nav className="nav nav--desktop" aria-label="Main menu">
          {nav.map((n) => (
            <Link key={n.href} className="nav__link" href={n.href} aria-current={path === n.href || (n.href !== "/rolex/discover" && path.startsWith(n.href + "/") && !(n.href === "/en/watches" && path.startsWith(PENS_EN))) ? "page" : undefined}>{n.label}</Link>
          ))}
        </nav>
        <Link className="logo" href="/en" aria-label="Knud Pedersen, home"><Logo tagline en /></Link>
        <div className="head-actions">
          <Link className="icon-btn" href="/en/search" aria-label="Search"><SearchIcon /></Link>
          <CompareLink />
          <Link className="icon-btn" href="/en/wishlist" aria-label="Wishlist"><HeartIcon /><WishlistCount /></Link>
          <Link className="lang-switch" href={da} hrefLang="da" lang="da" aria-label="Dansk version">DA</Link>
          <Link className="btn btn--sm hide-m" href="/en/book" aria-label="Book an appointment">Book</Link>
        </div>
      </div>
      </header>
      {menu && (
        <div className="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu" onKeyDown={(e) => e.key === "Escape" && setMenu(false)}>
          <div className="mobile-menu__top">
            <Link className="logo" href="/en" onClick={() => setMenu(false)}><Logo /></Link>
            <button className="icon-btn" type="button" aria-label="Close menu" onClick={() => setMenu(false)} autoFocus>✕</button>
          </div>
          <nav aria-label="Mobile menu">
            <Link className="mm-wish" href="/en/wishlist" onClick={() => setMenu(false)}><HeartIcon /> Wishlist <WishlistCount /></Link>
            {nav.map((n) => <Link key={n.href} href={n.href} onClick={() => setMenu(false)}>{n.label}</Link>)}
            <Link href="/en/pre-owned" onClick={() => setMenu(false)}>Pre-owned watches</Link>
            <Link href="/en/compare" onClick={() => setMenu(false)}>Compare watches</Link>
            <Link href="/en/search" onClick={() => setMenu(false)}>Search</Link>
            <Link href={da} hrefLang="da" lang="da" onClick={() => setMenu(false)}>Dansk</Link>
          </nav>
          <div className="mobile-menu__foot">
            <Link className="btn" href="/en/book" onClick={() => setMenu(false)}>Book an appointment</Link>
            <a className="btn btn--outline" href={`tel:${business.phoneE164}`}>Call +45 {business.phone}</a>
            <p className="muted">{business.street}, {business.postalCode} {business.city}, Denmark</p>
          </div>
        </div>
      )}
    </>
  );
}
