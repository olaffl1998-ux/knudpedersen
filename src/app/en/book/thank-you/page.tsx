import type { Metadata } from "next";
import { BookingReceipt } from "@/components/BookingFlow";

export const metadata: Metadata = { title: "Thank you for your request", robots: { index: false, follow: false } };

export default function BookThanksEn() {
  return (
    <section className="container container--narrow page-head" style={{ paddingBottom: 120 }}>
      <h1 className="sr-only">Receipt</h1>
      <BookingReceipt />
    </section>
  );
}
