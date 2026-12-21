import type { Metadata } from "next";
import Link from "next/link";
import { getBrand, getModelByKey, getModelsForBrand, modelHref, modelKey, models, type Model } from "@/data/catalog";
import WatchDetail, { type Variant } from "@/components/WatchDetail";
import ModelCard from "@/components/ModelCard";
import { Breadcrumbs, JsonLd } from "@/components/Seo";
import { SITE_URL, business, formatPrice } from "@/lib/site";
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
const toVariant = (m: Model, en: boolean): Variant => ({
  key: modelKey(m), href: L(modelHref(m), en), ref: m.ref, image: m.image, price: formatPrice(m.price), size: m.size,
  strap: tr(strapLabel(m), en),
  specs: [...Object.entries(m.specs), ...(m.size ? [["Størrelse", m.size] as [string, string]] : [])].map(([k, v]) => [tr(k, en), tr(v, en)] as [string, string]),
});

export const watchParams = () => models.map((m) => ({ slug: modelKey(m) }));

export function watchMeta(slug: string, en: boolean): Metadata {
  const m = getModelByKey(slug);
  const b = m && getBrand(m.brand);
  if (!m || !b) return {};
  return {
    title: `${b.name} ${m.name} ${m.ref}`,
    description: en
      ? `${b.name} ${m.name}${m.size ? ` ${m.size}` : ""}, ref. ${m.ref}. Recommended retail price ${formatPrice(m.price)}. See the watch and book an appointment at Knud Pedersen in Aarhus.`
      : `${b.name} ${m.name}${m.size ? ` ${m.size}` : ""}, ref. ${m.ref}. Vejledende pris ${formatPrice(m.price)}. Se uret og book tid hos Knud Pedersen i Aarhus.`,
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
  const detail = <WatchDetail brand={b.name} brandSlug={b.slug} name={m.name} variants={variants} initial={group.indexOf(m)} phone={business.phone} phoneE164={business.phoneE164} street={business.street} />;
  return (
    <>
      <div className="container"><Breadcrumbs en={en} items={[{ name: T("Ure", "Watches"), href: L("/ure", en) }, { name: b.name, href: brandHref }, { name: `${m.name} ${m.ref}`, href: L(modelHref(m), en) }]} /></div>
      {b.slug === "tudor" ? (
        // Tudor: samme opbygning som tudorwatch.com (stort produktbillede, navn med versaler, varianter og garanti)
        <div className="td td-pdp">
          <link rel="stylesheet" href="/fonts/archivo-wdth-wght-75-100-600-900.css" precedence="default" />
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
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "Product", name: `${b.name} ${m.name}`, sku: m.ref, mpn: m.ref,
        image: m.image ? `${SITE_URL}${m.image}` : undefined, brand: { "@type": "Brand", name: b.name }, url: `${SITE_URL}${L(modelHref(m), en)}`,
        offers: { "@type": "Offer", priceCurrency: "DKK", price: m.price, availability: "https://schema.org/InStoreOnly", seller: { "@id": `${SITE_URL}/#butik` } },
      }} />
    </>
  );
}
