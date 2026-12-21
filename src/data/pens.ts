import { PENS_RAW } from "./pens.raw";

/** Montblanc penne og tilbehør. Varer, varenumre og priser kommer fra den nuværende webshop (pens.raw.ts) */
export type PenKind = "penne" | "tilbehoer";
export type Pen = { slug: string; kind: PenKind; name: string; nameEn: string; ref: string; price: number; image?: string; oldId: string };

export const PENS_DA = "/maerker/montblanc/penne-og-tilbehoer";
export const PENS_EN = "/en/watches/montblanc/pens-and-accessories";

const slugify = (t: string) =>
  t.toLowerCase().replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa").replace(/&/g, "og")
    .normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function parse(): Pen[] {
  const seen = new Set<string>();
  return PENS_RAW.trim().split("\n").filter(Boolean).map((line) => {
    const [kind, oldId, name, nameEn, ref, price] = line.split("|");
    let slug = slugify(`${name} ${ref}`);
    if (seen.has(slug)) slug = `${slug}-${oldId}`;
    seen.add(slug);
    return { slug, kind: kind as PenKind, name, nameEn, ref, price: Number(price) || 0, oldId, image: `/billeder/shop/montblanc/${ref}.webp` };
  });
}

export const pens: Pen[] = parse();
/** Siden og menupunktet vises kun, når der er varer i pens.raw.ts */
export const PENS_LIVE = pens.length > 0;
export const getPen = (slug: string) => pens.find((p) => p.slug === slug);
export const penName = (p: Pen, en?: boolean) => (en ? p.nameEn : p.name);
export const penHref = (p: Pen) => `${PENS_DA}/${p.slug}`;
