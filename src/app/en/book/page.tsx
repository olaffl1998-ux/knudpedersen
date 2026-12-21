import type { Metadata } from "next";
import { Suspense } from "react";
import BookingFlow from "@/components/BookingFlow";
import { Breadcrumbs } from "@/components/Seo";
import { nonRolexBrands } from "@/data/catalog";
import { altFor } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Book an appointment – personal advice in the store",
  description: "Book an appointment at Knud Pedersen on Skt. Clemens Torv in Aarhus: see and try on watches, jewellery and wedding rings, or hand in your watch for service.",
  alternates: altFor("/book-tid", true),
};

export default function BookEn() {
  return (
    <>
      <div className="container"><Breadcrumbs en items={[{ name: "Book an appointment", href: "/en/book" }]} /></div>
      <section className="container container--narrow page-head">
        <span className="label">Book an appointment</span>
        <h1>Book an appointment in the store</h1>
        <p className="lead">Choose what you would like to talk about and find a time that suits you. We confirm the time by email. For Rolex, please <a href="/rolex/contact-aarhus#book">book here</a>.</p>
        <p className="lead">You are also welcome to just drop in. You will find us at Skt. Clemens Torv 6 in Aarhus.</p>
      </section>
      <section className="container container--narrow" style={{ paddingBottom: 120 }}>
        <Suspense><BookingFlow brands={nonRolexBrands.map((b) => ({ slug: b.slug, name: b.name }))} /></Suspense>
      </section>
    </>
  );
}
