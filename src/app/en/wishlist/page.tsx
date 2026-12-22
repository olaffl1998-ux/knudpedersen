import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Seo";
import { WishlistClient } from "@/components/ProductList";
import { productIndex } from "@/lib/productIndex";
import { altFor } from "@/lib/i18n";

export const metadata: Metadata = { title: "Wishlist", description: "Your saved watches and jewellery at Knud Pedersen in Aarhus.", alternates: altFor("/oenskeliste", true), robots: { index: false, follow: true } };

export default function WishlistEn() {
  return (
    <>
      <div className="container"><Breadcrumbs en items={[{ name: "Wishlist", href: "/en/wishlist" }]} /></div>
      <section className="container page-head"><span className="label">Wishlist</span><h1>Your saved favourites</h1><p className="lead">Save watches and jewellery you would like to see, and book an appointment so we have them ready for you in the store.</p></section>
      <section className="container" style={{ paddingBottom: 120 }}><WishlistClient items={productIndex()} /></section>
    </>
  );
}
