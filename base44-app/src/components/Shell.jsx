"use client";
import Link from "@/lib/next/link";
import { usePathname } from "@/lib/next/navigation";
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
    return (<div className="preview-flag">
      {en ? "Preview. Watches and prices come from the current web shop and must be reviewed before launch." : "Forhåndsvisning. Ure og priser er hentet fra den nuværende webshop og skal gennemgås før lancering."}
    </div>);
}
/** "Dansk" i den engelske bund: samme side på dansk */
export function DaLink() {
    const path = usePathname() || "/en";
    return <Link href={daPathOf(path)} hrefLang="da" lang="da">Dansk</Link>;
}
