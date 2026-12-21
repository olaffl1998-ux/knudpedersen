import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Seo";
import { CompareClient } from "@/components/CompareClient";
import { compareItems } from "@/lib/compareItems";
import { altFor } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Sammenlign ure",
  description: "Sammenlign op til tre ure side om side: størrelse, materiale, urværk, vandtæthed og vejledende pris.",
  alternates: altFor("/sammenlign", false),
  robots: { index: false, follow: true },
};

export default function Sammenlign() {
  return (
    <>
      <div className="container"><Breadcrumbs items={[{ name: "Ure", href: "/ure" }, { name: "Sammenlign", href: "/sammenlign" }]} /></div>
      <section className="container page-head"><span className="label">Sammenlign</span><h1>Ure side om side</h1><p className="lead">Se op til tre ure ved siden af hinanden. Book en tid, så kan du prøve dem på håndleddet i butikken.</p></section>
      <section className="container" style={{ paddingBottom: 120 }}><CompareClient items={compareItems()} /></section>
    </>
  );
}
