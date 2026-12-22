import type { Metadata } from "next";
import Link from "next/link";
import { enAlternates, enJewellery, enJewelleryTypes } from "@/data/en";
import { jewelleryCategories, piecesOfType } from "@/data/categories";
import { pieces } from "@/data/jewellery";
import { thumb } from "@/lib/site";
import VisitBlock from "@/components/en/VisitBlock";
import { Breadcrumbs } from "@/components/Seo";

export const metadata: Metadata = {
  title: "Jewellery in Aarhus – Marselis, Georg Jensen, Chopard and Gucci",
  description: "Rings, earrings, necklaces and bracelets in precious metals with certified diamonds at Knud Pedersen in Aarhus.",
  alternates: enAlternates("/en/jewellery"),
};

export default function JewelleryEn() {
  return (
    <>
      <div className="container"><Breadcrumbs en items={[{ name: "Jewellery", href: "/en/jewellery" }]} /></div>
      <section className="container page-head jw-head">
        <span className="label">Jewellery</span>
        <h1>Jewellery in precious metals</h1>
        <p className="lead">Rings, bracelets, earrings and necklaces with certified diamonds. Our jewellery is not sold online. Book an appointment and we will have the pieces ready for you.</p>
      </section>
      <section className="container" aria-label="Jewellery houses">
        <ul className="hp-jw__tiles">
          {enJewellery.map((t) => (
            <li key={t.href}><Link href={t.href} className="hp-jw__tile">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className="hp-jw__img" style={{ ["--z" as string]: t.zoom } as React.CSSProperties}><img src={t.img} alt={t.alt} loading="eager" decoding="async" /></span>
              <span className="hp-jw__name">{t.name}</span><span className="hp-jw__line">{t.line}</span>
              <span className="en-tile-text">{t.text}</span>
            </Link></li>
          ))}
        </ul>
      </section>
      <section className="section" aria-labelledby="jw-types-h">
        <div className="container">
          <div className="hp-jw__head"><span className="label">Find your piece</span><h2 id="jw-types-h">By type</h2></div>
          <ul className="jw-types">
            {enJewelleryTypes.map((l) => {
              const type = jewelleryCategories.find((c) => l.href.endsWith(`/${c.slug}`))?.type;
              const list = type ? piecesOfType(type) : [];
              const top = type ? list.filter((p) => p.image).sort((x, y) => y.price - x.price)[0] : pieces.find((p) => p.image && /Aisling/.test(p.image));
              return (
                <li key={l.href}>
                  <Link href={l.href} className="jw-type">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <span className="jw-type__img">{top?.image && <img src={thumb(top.image)} alt="" loading="lazy" />}</span>
                    <strong>{l.label}</strong>
                    <span>{type ? `${list.length} ${list.length === 1 ? "piece" : "pieces"}` : "Page in Danish"}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
      <section className="section">
        <div className="container container--narrow center">
          <span className="label">The workshop</span>
          <h2>Restringing, resizing and repairs</h2>
          <p>Our goldsmiths restring pearl necklaces, resize rings and repair jewellery in our own workshop. Bring your piece to the store.</p>
        </div>
      </section>
      <VisitBlock />
    </>
  );
}
