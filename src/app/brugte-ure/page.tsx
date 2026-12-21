import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Seo";
import UsedWatchForm from "@/components/UsedWatchForm";
import { brands } from "@/data/catalog";
import { altFor } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Brugte ure i Aarhus – forespørg på et brugt ur",
  description: "Leder du efter et brugt ur? Fortæl os mærke, model og budget, så kontakter Knud Pedersen dig, når vi har et ur, der passer.",
  alternates: altFor("/brugte-ure", false),
};

export default function BrugteUre() {
  const names = brands.map((b) => b.name);
  return (
    <>
      <div className="container"><Breadcrumbs items={[{ name: "Ure", href: "/ure" }, { name: "Brugte ure", href: "/brugte-ure" }]} /></div>
      <section className="container page-head">
        <span className="label">Brugte ure</span>
        <h1>Forespørg på et brugt ur</h1>
        <p className="lead">Udvalget af brugte ure skifter løbende. Fortæl os, hvad du leder efter, så kontakter vi dig med stand, papirer og garanti, når vi har et ur, der passer.</p>
      </section>
      <section className="container used-grid" style={{ paddingBottom: 120 }}>
        <div><UsedWatchForm brands={names} /></div>
        <aside className="used-grid__aside">
          <h2 className="h4">Rolex Certified Pre-Owned</h2>
          <p className="muted">Certificerede brugte Rolex-ure med Rolex-garanti.</p>
          <p><Link className="link-arrow" href="/rolex-certified-pre-owned">Rolex Certified Pre-Owned</Link></p>
        </aside>
      </section>
    </>
  );
}
