import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Seo";
import { SearchClient } from "@/components/ProductList";
import { productIndex } from "@/lib/productIndex";
import { altFor } from "@/lib/i18n";

export const metadata: Metadata = { title: "Search", description: "Search watches, jewellery and pages at Knud Pedersen in Aarhus.", alternates: altFor("/soeg", true), robots: { index: false, follow: true } };

export default function SearchEn() {
  return (
    <>
      <div className="container"><Breadcrumbs en items={[{ name: "Search", href: "/en/search" }]} /></div>
      <section className="container page-head"><span className="label">Search</span><h1>Find a watch or piece of jewellery</h1></section>
      <section className="container" style={{ paddingBottom: 120 }}><SearchClient items={productIndex()} /></section>
    </>
  );
}
