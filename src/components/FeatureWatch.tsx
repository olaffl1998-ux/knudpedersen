import Link from "next/link";
import { getBrand, getModelByKey, modelHref, type Model } from "@/data/catalog";
import { getJewelleryBrand, getPiece, pieceHref } from "@/data/jewellery";
import { getPen, penHref } from "@/data/pens";
import type { Ekstra } from "@/data/katalog";
import { priceText } from "@/lib/site";
import { describe } from "@/components/views/WatchView";

type Focus = { brand: string; name: string; ref: string; image: string; alt: string; price: number; href: string; text: string; specs: [string, string][]; see: string; book: string };
const alt = (x: Ekstra, a: string) => x.billeder?.[0]?.da || a;

function watch(m: Model, text?: string): Focus | null {
  const b = getBrand(m.brand)!;
  return m.image ? {
    brand: b.name, name: m.name, ref: m.ref, image: m.image, alt: alt(m, `${b.name} ${m.name}, reference ${m.ref}`), price: m.price, href: modelHref(m), text: m.tekst?.da || text || describe(m, false), see: "Se uret",
    specs: [...(m.size ? [["Størrelse", m.size] as [string, string]] : []), ...Object.entries(m.specs).filter(([k]) => k !== "Reference").slice(0, 5)], book: `maerke=${b.slug}`,
  } : null;
}
/** Varen, der er valgt til "I fokus" i admin. Nøglen er den samme som i databasen, fx ur:tudor-… */
export function focusFrom(key: string | null, text: Record<string, string>): Focus | null {
  const [, kind, id] = key?.match(/^(\w+):(.+)$/) ?? [];
  if (kind === "ur") { const m = getModelByKey(id); return m ? watch(m, text[m.ref]) : null; }
  if (kind === "smykke") {
    const [bs, slug] = id.split("/"), p = getPiece(bs, slug), b = getJewelleryBrand(bs);
    return p?.image && b ? { brand: b.name, name: p.name, ref: p.ref, image: p.image, alt: alt(p, `${b.name} ${p.name}`), price: p.price, href: pieceHref(p), text: p.tekst?.da ?? "", see: "Se smykket", specs: [["Type", p.type], ...(p.metal ? [["Metal", p.metal] as [string, string]] : [])], book: "formaal=smykker" } : null;
  }
  const p = kind === "pen" ? getPen(id) : undefined;
  return p?.image ? { brand: "Montblanc", name: p.name, ref: p.ref, image: p.image, alt: alt(p, `Montblanc ${p.name}`), price: p.price, href: penHref(p), text: p.tekst?.da ?? "", see: "Se varen", specs: [], book: "formaal=andet" } : null;
}

/** Mørkt afsnit i fuld bredde med ét produkt i fokus */
export default function FeatureWatch({ item: f, kicker }: { item: Focus; kicker: string }) {
  return (
    <section className="fx" aria-labelledby="fx-h">
      <div className="fx__media">
        <span className="fx__glow" aria-hidden="true" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={f.image} alt={f.alt} loading="eager" />
      </div>
      <div className="fx__text">
        <span className="label">{kicker}</span>
        <h2 id="fx-h"><small>{f.brand}</small>{f.name}</h2>
        {f.text && <p>{f.text}</p>}
        <dl className="fx__specs">
          {f.ref && <div><dt>Reference</dt><dd>{f.ref}</dd></div>}
          {f.specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
        <p className="fx__price">{f.price > 0 && <small>Vejledende udsalgspris</small>}{priceText(f.price)}</p>
        <div className="btn-row">
          <Link className="btn btn--light" href={f.href}>{f.see}</Link>
          <Link className="link-arrow link-arrow--light" href={`/book-tid?emne=${encodeURIComponent(`${f.brand} ${f.name} ${f.ref}`.trim())}&${f.book}`}>{f.see === "Se uret" ? "Book en tid og prøv det" : "Book en tid og se det"}</Link>
        </div>
      </div>
    </section>
  );
}
