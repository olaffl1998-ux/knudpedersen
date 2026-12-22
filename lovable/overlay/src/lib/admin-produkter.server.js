import { productIndex } from "@/lib/productIndex";

/** Sidens produkter til admin. Rolex er ikke med: det indhold er låst for alle */
export const alleProdukter = () => productIndex().map((p) => ({ id: p.id, navn: p.name, maerke: p.brand, ref: p.ref, slags: p.kind, link: p.href, billede: !!p.image, pris: !!p.price }));

/** Hvad mangler produktet? Priser nævnes kun for roller, der må se priser */
const mangler = (p, maaPris) => [!p.billede && "billede", maaPris && !p.pris && "pris"].filter(Boolean);

export function produktTal(liste, gennemgaaet, maaPris) {
  const g = new Set(gennemgaaet);
  return { mangler: liste.filter((p) => mangler(p, maaPris).length).length, medPris: maaPris, gennemgang: liste.filter((p) => !g.has(p.id)).length };
}
/** vis: "mangler" eller "gennemgang" (ikke gennemgået i 90 dage). Dem, der aldrig er gennemgået, kommer først, og så de ældste */
export function produktListe(liste, raekker, vis, maaPris, nu = Date.now()) {
  const g = new Map(raekker.map((r) => [r.produkt_id, r.gennemgaaet]));
  const graense = nu - 90 * 864e5;
  return liste
    .map((p) => ({ id: p.id, navn: p.navn, maerke: p.maerke, ref: p.ref, slags: p.slags, link: p.link, mangler: mangler(p, maaPris), gennemgaaet: g.get(p.id) ?? null }))
    .filter((p) => (vis === "mangler" ? p.mangler.length : !p.gennemgaaet || Date.parse(p.gennemgaaet) <= graense))
    .sort((a, b) => (a.gennemgaaet ? Date.parse(a.gennemgaaet) : 0) - (b.gennemgaaet ? Date.parse(b.gennemgaaet) : 0));
}
