import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Seo";
import { CompareClient } from "@/components/CompareClient";
import { compareItems } from "@/lib/compareItems";
import { altFor } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Compare watches",
  description: "Compare up to three watches side by side: size, material, movement, water resistance and recommended retail price.",
  alternates: altFor("/sammenlign", true),
  robots: { index: false, follow: true },
};

export default function CompareEn() {
  return (
    <>
      <div className="container"><Breadcrumbs en items={[{ name: "Watches", href: "/en/watches" }, { name: "Compare", href: "/en/compare" }]} /></div>
      <section className="container page-head"><span className="label">Compare</span><h1>Watches side by side</h1><p className="lead">See up to three watches next to each other. Book an appointment and try them on in the store.</p></section>
      <section className="container" style={{ paddingBottom: 120 }}><CompareClient items={compareItems()} /></section>
    </>
  );
}
