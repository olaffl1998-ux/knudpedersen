import type { Metadata } from "next";
import { enAlternates } from "@/data/en";
import { Breadcrumbs } from "@/components/Seo";
import NewsList from "@/components/NewsList";
import { harNyheder } from "@/data/indhold";

export function generateMetadata(): Metadata {
  return {
    title: "News",
    description: "News from Knud Pedersen on Skt. Clemens Torv in Aarhus.",
    alternates: enAlternates("/en/news"),
    ...(harNyheder() ? {} : { robots: { index: false, follow: true } }),
  };
}

export default function NewsEn() {
  return (
    <>
      <div className="container"><Breadcrumbs en items={[{ name: "News", href: "/en/news" }]} /></div>
      <section className="container page-head jw-head"><span className="label">In the store</span><h1>News</h1><p className="lead">See what is happening on Skt. Clemens Torv.</p></section>
      <section className="container" style={{ paddingBottom: 120 }}><NewsList en /></section>
    </>
  );
}
