import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Seo";
import UsedWatchForm from "@/components/UsedWatchForm";
import { brands } from "@/data/catalog";
import { altFor } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Pre-owned watches in Aarhus – request a pre-owned watch",
  description: "Looking for a pre-owned watch? Tell us the brand, model and budget, and Knud Pedersen will contact you when we have a watch that fits.",
  alternates: altFor("/brugte-ure", true),
};

export default function PreOwnedEn() {
  return (
    <>
      <div className="container"><Breadcrumbs en items={[{ name: "Watches", href: "/en/watches" }, { name: "Pre-owned watches", href: "/en/pre-owned" }]} /></div>
      <section className="container page-head">
        <span className="label">Pre-owned watches</span>
        <h1>Request a pre-owned watch</h1>
        <p className="lead">Our selection of pre-owned watches changes all the time. Tell us what you are looking for, and we will contact you with condition, papers and warranty when we have a watch that fits.</p>
      </section>
      <section className="container used-grid" style={{ paddingBottom: 120 }}>
        <div><UsedWatchForm brands={brands.map((b) => b.name)} en /></div>
        <aside className="used-grid__aside">
          <h2 className="h4">Rolex Certified Pre-Owned</h2>
          <p className="muted">Certified pre-owned Rolex watches with a Rolex warranty.</p>
          <p><Link className="link-arrow" href="/rolex-certified-pre-owned">Rolex Certified Pre-Owned</Link></p>
        </aside>
      </section>
    </>
  );
}
