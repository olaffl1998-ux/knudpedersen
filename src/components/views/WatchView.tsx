import type { Metadata } from "next";
import Link from "next/link";
import { genderOf, getBrand, getModelByKey, getModelsForBrand, modelHref, modelKey, models, type Model } from "@/data/catalog";
import WatchDetail, { type Variant } from "@/components/WatchDetail";
import ModelCard from "@/components/ModelCard";
import { Breadcrumbs, JsonLd } from "@/components/Seo";
import { availability } from "@/components/ProductStatus";
import { SITE_URL, absUrl, business, formatPrice, priceText } from "@/lib/site";
import { L, altFor, tr } from "@/lib/i18n";

/** Rem/lænke ud fra mærkets referencekode og "Leveres på" */
function strapLabel(m: Model): string {
  const r = m.ref.toUpperCase();
  if (m.brand === "tag-heuer") {
    const c = r.split(".")[1] ?? "";
    if (/^B[A-Z]/.test(c)) return "Lænke i stål";
    if (/^FC/.test(c)) return "Læderrem";
    if (/^F[TS]/.test(c)) return "Gummirem";
  }
  const on = m.specs["Leveres på"];
  return on === "Lænke" ? "Lænke" : on === "Rem" ? "Rem" : on || "Udførelse";
}
/** Kort beskrivelse, kun ud fra urets egne data. Mangler et felt, udelades det */
const CASE: Record<string, [string, string]> = { "Stål": ["stål", "Steel"], "Guld": ["guld", "Gold"], "Titanium": ["titanium", "Titanium"], "Stål og guld": ["stål og guld", "Steel and gold"], "Bronze": ["bronze", "Bronze"], "Sølv": ["sølv", "Silver"], "Keramik": ["keramik", "Ceramic"], "Rosaguld": ["rosaguld", "Rose gold"], "Carbon": ["carbon", "Carbon"] };
function movement(v: string, en: boolean): string {
  const [kind, ...rest] = v.split(", ");
  const base: Record<string, [string, string]> = { Automatik: ["automatisk urværk", "automatic movement"], "Manuelt optræk": ["håndoptrukket urværk", "hand-wound movement"], Mekanisk: ["mekanisk urværk", "mechanical movement"], Quartz: ["quartzurværk", "quartz movement"], Solargraph: ["Solargraph-urværk", "Solargraph movement"] };
  const b = base[kind]; if (!b) return "";
  return (en ? b[1] : b[0]) + (rest.length ? ` (${rest.join(", ")})` : "");
}
export function describe(m: Model, en: boolean): string {
  const s = m.specs, parts: string[] = [];
  const c = s["Kasse"] && CASE[s["Kasse"]];
  if (c) parts.push(en ? `${c[1]} case${m.size ? `, ${m.size}` : ""}` : `Kasse i ${c[0]}${m.size ? ` på ${m.size}` : ""}`);
  else if (m.size) parts.push(en ? `${m.size} case` : `Kasse på ${m.size}`);
  const mv = s["Urværk"] && movement(s["Urværk"], en); if (mv) parts.push(mv);
  if (s["Vandtæthed"]) parts.push(en ? `water-resistant to ${s["Vandtæthed"]}` : `vandtæt til ${s["Vandtæthed"]}`);
  if (!parts.length) return "";
  let out = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} ${en ? "and" : "og"} ${parts[parts.length - 1]}.` : `${parts[0]}.`;
  const on = s["Leveres på"];
  if (on) out += en ? ` Supplied on a ${on === "Lænke" ? "bracelet" : "strap"}.` : ` Leveres på ${on === "Lænke" ? "lænke" : "rem"}.`;
  return out;
}

/** Lignende ure fra andre mærker: samme type (dame/herre), pris inden for ±35 %, højst ét pr. mærke */
function similar(m: Model, n = 4): Model[] {
  const g = genderOf(m), seen = new Set<string>([m.brand]);
  const pool = models.filter((x) => x.image && x.brand !== m.brand && x.price > 0 && m.price > 0 && Math.abs(x.price - m.price) / m.price <= 0.35 && (genderOf(x) === g || g === "Unisex" || genderOf(x) === "Unisex"))
    .sort((a, b) => Math.abs(a.price - m.price) - Math.abs(b.price - m.price));
  const out: Model[] = [];
  for (const x of pool) { if (seen.has(x.brand)) continue; seen.add(x.brand); out.push(x); if (out.length === n) break; }
  return out;
}

const toVariant = (m: Model, en: boolean): Variant => ({
  key: modelKey(m), href: L(modelHref(m), en), ref: m.ref, image: m.image, price: priceText(m.price, en), onRequest: !m.price, status: m.status, text: en ? m.tekst?.en : m.tekst?.da, gallery: m.billeder, size: m.size,
  strap: tr(strapLabel(m), en), desc: describe(m, en),
  specs: [...Object.entries(m.specs), ...(m.size ? [["Størrelse", m.size] as [string, string]] : [])].map(([k, v]) => [tr(k, en), tr(v, en)] as [string, string]),
});

export const watchParams = () => models.map((m) => ({ slug: modelKey(m) }));

export function watchMeta(slug: string, en: boolean): Metadata {
  const m = getModelByKey(slug);
  const b = m && getBrand(m.brand);
  if (!m || !b) return {};
  return {
    title: `${b.name} ${m.name} ${m.ref}${en ? " – watch in Aarhus" : ""}`,
    description: en
      ? `${b.name} ${m.name}${m.size ? ` ${m.size}` : ""}, ref. ${m.ref}. ${m.price ? `Recommended retail price ${formatPrice(m.price)}. ` : ""}See the watch and book an appointment at Knud Pedersen in Aarhus.`
      : `${b.name} ${m.name}${m.size ? ` ${m.size}` : ""}, ref. ${m.ref}. ${m.price ? `Vejledende pris ${formatPrice(m.price)}. ` : ""}Se uret og book tid hos Knud Pedersen i Aarhus.`,
    openGraph: m.image ? { images: [m.image] } : undefined,
    alternates: altFor(modelHref(m), en),
  };
}

export default function WatchView({ slug, en = false }: { slug: string; en?: boolean }) {
  const m = getModelByKey(slug)!;
  const b = getBrand(m.brand)!;
  const T = (da: string, e: string) => (en ? e : da);
  // Samme ur (mærke, model og størrelse) i andre udførelser, som butikken fører
  const siblings = models.filter((x) => x.brand === m.brand && x.name === m.name && x.size === m.size && x.image);
  const group = siblings.some((x) => x === m) ? siblings : [m, ...siblings];
  // Navngiv udførelser med samme rem, så de kan skelnes
  const variants = group.map((x) => toVariant(x, en));
  const count: Record<string, number> = {};
  for (const v of variants) count[v.strap] = (count[v.strap] ?? 0) + 1;
  for (const v of variants) if (count[v.strap] > 1) v.strap = `${v.strap} · ${v.ref.split(/[.\s-]/).slice(-2).join(".")}`;
  const related = getModelsForBrand(b.slug).filter((x) => !group.includes(x) && (x.collection === m.collection || !m.collection)).slice(0, 4);
  const brandHref = L(`/maerker/${b.slug}`, en);
  const alike = similar(m);
  const detail = <WatchDetail brand={b.name} brandSlug={b.slug} name={m.name} variants={variants} initial={group.indexOf(m)} phone={business.phone} phoneE164={business.phoneE164} street={business.street} />;
  return (
    <>
      <div className="container"><Breadcrumbs en={en} items={[{ name: T("Ure", "Watches"), href: L("/ure", en) }, { name: b.name, href: brandHref }, { name: `${m.name} ${m.ref}`, href: L(modelHref(m), en) }]} /></div>
      {b.slug === "tudor" ? (
        // Tudor: samme opbygning som tudorwatch.com (stort produktbillede, navn med versaler, varianter og garanti)
        <div className="td td-pdp">
          <link rel="stylesheet" href="/fonts/archivo-wdth-wght-75-100-600-900.css" />
          {detail}
          <ul className="container td-pdp__checks">
            <li><span aria-hidden="true">✓</span>{T("Tudors femårige garanti, som kan overdrages", "Tudor's transferable five-year warranty")}</li>
            <li><span aria-hidden="true">✓</span>{T("Officiel Tudor-forhandler i Aarhus", "Official Tudor retailer in Aarhus")}</li>
            <li><span aria-hidden="true">✓</span>{T(`Se og prøv uret i butikken på ${business.street}`, `See and try on the watch in our store on ${business.street}`)}</li>
          </ul>
        </div>
      ) : detail}
      {related.length > 0 && (
        <section className="section container">
          <div className="section-head"><h2>{T(`Flere fra ${b.name}`, `More from ${b.name}`)}</h2><Link className="link-arrow" href={brandHref}>{T("Se alle", "See all")}</Link></div>
          <ul className="cards">{related.map((x) => <li key={x.slug}><ModelCard model={x} /></li>)}</ul>
        </section>
      )}
      {alike.length > 0 && (
        <section className="section container" aria-labelledby="alike-h">
          <div className="section-head"><h2 id="alike-h">{T("Lignende ure", "Similar watches")}</h2></div>
          <ul className="cards">{alike.map((x) => <li key={x.slug}><ModelCard model={x} /></li>)}</ul>
        </section>
      )}
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "Product", name: `${b.name} ${m.name}`, sku: m.ref, mpn: m.ref, description: (en ? m.tekst?.en : m.tekst?.da) || describe(m, en) || undefined,
        image: m.image ? absUrl(m.image) : undefined, brand: { "@type": "Brand", name: b.name }, url: `${SITE_URL}${L(modelHref(m), en)}`,
        ...(m.price ? { offers: { "@type": "Offer", priceCurrency: "DKK", price: m.price, availability: availability(m.status), seller: { "@id": `${SITE_URL}/#butik` } } } : {}),
      }} />
    </>
  );
}
