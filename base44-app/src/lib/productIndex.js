import { getBrand, modelHref, modelKey, models } from "@/data/catalog";
import { getJewelleryBrand, pieceHref, pieces } from "@/data/jewellery";
import { penHref, pens } from "@/data/pens";
export function productIndex() {
    return [
        ...models.map((m) => ({ id: `ur:${modelKey(m)}`, kind: "Ur", brand: getBrand(m.brand)?.name || m.brand, name: m.name, ref: m.ref || "", href: modelHref(m), image: m.image || null, price: m.price ?? null })),
        ...pieces.map((p) => ({ id: `smykke:${p.brand}/${p.slug}`, kind: "Smykke", brand: getJewelleryBrand(p.brand)?.name || p.brand, name: p.name, ...(p.nameEn ? { nameEn: p.nameEn } : {}), ref: p.ref || "", href: pieceHref(p), image: p.image || null, price: p.price ?? null })),
        ...pens.map((p) => ({ id: `pen:${p.slug}`, kind: p.kind === "penne" ? "Pen" : "Tilbehør", brand: "Montblanc", name: p.name, nameEn: p.nameEn, ref: p.ref, href: penHref(p), image: p.image || null, price: p.price || null })),
    ];
}
