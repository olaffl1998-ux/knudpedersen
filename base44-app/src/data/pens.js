import { PENS_RAW } from "./pens.raw";
import { ekstra, foelgKatalog } from "./katalog";
export const PENS_DA = "/maerker/montblanc/penne-og-tilbehoer";
export const PENS_EN = "/en/watches/montblanc/pens-and-accessories";
const slugify = (t) => t.toLowerCase().replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa").replace(/&/g, "og")
    .normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
function parse() {
    const seen = new Set();
    return PENS_RAW.trim().split("\n").filter(Boolean).map((line) => {
        const [kind, oldId, name, nameEn, ref, price] = line.split("|");
        let slug = slugify(`${name} ${ref}`);
        if (seen.has(slug))
            slug = `${slug}-${oldId}`;
        seen.add(slug);
        return { slug, kind: kind, name, nameEn, ref, price: Number(price) || 0, oldId, image: `/billeder/shop/montblanc/${ref}.webp` };
    });
}
export const pens = parse();
const tilRaekke = (p) => ({
    noegle: `pen:${p.slug}`, slug: p.slug, kategori: p.kind === "penne" ? "pen" : "tilbehoer", maerke: "montblanc", navn: p.name, navn_en: p.nameEn, ref: p.ref, pris: p.price || null, billeder: p.image ? [{ src: p.image }] : [], gl_id: p.oldId,
});
export const penFra = (r, base = "") => ({
    slug: r.slug, kind: r.kategori === "pen" ? "penne" : "tilbehoer", name: r.navn, nameEn: r.navn_en || r.navn, ref: r.ref, price: r.pris ?? 0, oldId: r.gl_id ?? "", ...ekstra(r, base),
});
export const penRaekker = foelgKatalog(pens, (k) => k === "pen" || k === "tilbehoer", tilRaekke, penFra);
/** Siden og menupunktet vises kun, når der er varer */
export const pensLive = () => pens.length > 0;
export const getPen = (slug) => pens.find((p) => p.slug === slug);
export const penName = (p, en) => (en ? p.nameEn : p.name);
export const penHref = (p) => `${PENS_DA}/${p.slug}`;
