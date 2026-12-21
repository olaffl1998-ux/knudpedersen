import type { Metadata } from "next";
import { BookingReceipt } from "@/components/BookingFlow";

export const metadata: Metadata = { title: "Tak for din forespørgsel", robots: { index: false, follow: false } };

export default function BookTak() {
  return (
    <section className="container container--narrow page-head" style={{ paddingBottom: 120 }}>
      <h1 className="sr-only">Kvittering</h1>
      <BookingReceipt />
    </section>
  );
}
