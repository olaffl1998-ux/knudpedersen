"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEn } from "@/lib/useEn";
import { daPathOf } from "@/lib/i18n";

/** Spring-til-indhold-link og forhåndsvisningsbjælken på det rigtige sprog */
export function SkipLink() {
  const en = useEn();
  return <a className="skip" href="#indhold">{en ? "Skip to content" : "Gå til indhold"}</a>;
}

/** Vises, indtil siden lanceres (styres af LAUNCHED i src/lib/site.ts sammen med noindex og robots.txt) */
export function PreviewFlag() {
  const en = useEn();
  return (
    <div className="preview-flag">
      {en ? "Preview. Watches and prices come from the current web shop and must be reviewed before launch." : "Forhåndsvisning. Ure og priser er hentet fra den nuværende webshop og skal gennemgås før lancering."}
    </div>
  );
}

/** "Dansk" i den engelske bund: samme side på dansk */
export function DaLink() {
  const path = usePathname() || "/en";
  return <Link href={daPathOf(path)} hrefLang="da" lang="da">Dansk</Link>;
}

/** Diskret fast bundbjælke på mobil med "Book tid" og "Ring". Skjules på bookingsiderne, mens cookieboksen
    eller sammenligningsbjælken er åben, og mens man skriver i et formularfelt (styret i CSS). Siden får
    luft i bunden svarende til bjælkens højde, så den aldrig dækker indhold. */
export function MobileBar({ phone, tel }: { phone: string; tel: string }) {
  const en = useEn();
  const path = usePathname() || "/";
  if (/^\/(book-tid|en\/book)(\/|$)/.test(path)) return null;
  return (
    <nav className="mbar" aria-label={en ? "Quick actions" : "Genveje"}>
      <Link className="mbar__btn mbar__btn--main" href={en ? "/en/book" : "/book-tid"}>{en ? "Book an appointment" : "Book tid"}</Link>
      <a className="mbar__btn" href={`tel:${tel}`} aria-label={`${en ? "Call" : "Ring"} ${phone}`}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" fill="currentColor" /></svg>
        {en ? "Call" : "Ring"}
      </a>
    </nav>
  );
}
