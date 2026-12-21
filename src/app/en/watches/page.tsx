import type { Metadata } from "next";
import Link from "next/link";
import { enAlternates, enWatchBrands } from "@/data/en";
import VisitBlock from "@/components/en/VisitBlock";
import Catalog from "@/components/Catalog";
import { models, priceBands } from "@/data/catalog";
import { watchCategories } from "@/data/categories";
import { toItems } from "@/lib/watchItems";
import { tr } from "@/lib/i18n";
import { Breadcrumbs } from "@/components/Seo";

export const metadata: Metadata = {
  title: "Watches in Aarhus – Rolex, Tudor, Omega, Breitling and more",
  description: "Official Rolex Retailer and authorised dealer of Tudor, Omega, Breitling, Grand Seiko, TAG Heuer, Longines and more on Skt. Clemens Torv in Aarhus.",
  alternates: enAlternates("/en/watches"),
};

export default function WatchesEn() {
  return (
    <>
      <div className="container"><Breadcrumbs en items={[{ name: "Watches", href: "/en/watches" }]} /></div>
      <section className="container page-head jw-head">
        <span className="label">Watches</span>
        <h1>Our watch brands</h1>
        <p className="lead">See and try the watches in our store in Aarhus. All watches come with the manufacturer&apos;s international warranty. Prices are recommended retail prices in Danish kroner.</p>
        <nav className="subcats" aria-label="Categories"><ul>{watchCategories.map((c) => <li key={c.slug}><Link href={`/en/watches/${c.slug}`}>{tr(c.label, true)}</Link></li>)}<li><Link href="/en/pre-owned">Pre-owned watches</Link></li></ul></nav>
      </section>
      <section className="container section" aria-label="Watch brands">
        <ul className="en-brands en-brands--big">
          <li><Link href="/rolex/discover"><strong>Rolex</strong><span>Official Rolex Retailer and authorised Rolex service centre.</span></Link></li>
          {enWatchBrands.map((b) => <li key={b.slug}><Link href={`/en/watches/${b.slug}`}><strong>{b.name}</strong><span>{b.text}</span></Link></li>)}
        </ul>
      </section>
      <section className="container section" id="all-watches" aria-labelledby="all-h">
        <div className="section-head"><div><span className="label">The selection</span><h2 id="all-h">All {models.length} watches</h2></div></div>
        <Catalog items={toItems(models)} bandOrder={priceBands.map((b) => b.label)} />
      </section>
      <VisitBlock />
    </>
  );
}
