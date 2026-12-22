import type { Metadata } from "next";
import { daAlternates } from "@/data/en";
import { Breadcrumbs } from "@/components/Seo";
import NewsList from "@/components/NewsList";
import { harNyheder } from "@/data/indhold";

/** Siden er skjult for søgemaskiner, indtil mindst én nyhed er offentliggjort i admin */
export function generateMetadata(): Metadata {
  return {
    title: "Nyheder",
    description: "Nyt fra Knud Pedersen på Skt. Clemens Torv i Aarhus.",
    alternates: daAlternates("/nyheder"),
    ...(harNyheder() ? {} : { robots: { index: false, follow: true } }),
  };
}

export default function Nyheder() {
  return (
    <>
      <div className="container"><Breadcrumbs items={[{ name: "Nyheder", href: "/nyheder" }]} /></div>
      <section className="container page-head"><span className="label">I butikken</span><h1>Nyheder</h1><p className="lead">Her kan du se, hvad der sker på Skt. Clemens Torv.</p></section>
      <section className="container" style={{ paddingBottom: 120 }}><NewsList /></section>
    </>
  );
}
