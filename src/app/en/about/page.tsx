import type { Metadata } from "next";
import TimelineLine from "@/components/TimelineLine";
import { enAlternates } from "@/data/en";
import VisitBlock from "@/components/en/VisitBlock";
import { historie } from "@/data/indhold";
import { Breadcrumbs } from "@/components/Seo";
import { StaffCards } from "@/components/StoreContent";

export const metadata: Metadata = {
  title: "About Knud Pedersen – watches and jewellery in Aarhus",
  description: "Founded in Vestergade, Aarhus, in 1887 and on Clemens Torv since 1967. A watch and jewellery store with its own workshop, Official Rolex and Tudor Retailer and authorised Rolex service centre.",
  alternates: enAlternates("/en/about"),
};

export default function AboutEn() {
  const kapitler = historie();
  return (
    <>
      <div className="container"><Breadcrumbs en items={[{ name: "About us", href: "/en/about" }]} /></div>
      <section className="container page-head jw-head">
        <span className="label">About us</span>
        <h1>Watches and jewellery on Skt. Clemens Torv</h1>
        <p className="lead">Knud Pedersen was founded in Vestergade in 1887 and moved to Clemens Torv in 1967. Today we are a watch and jewellery store in the centre of Aarhus with its own workshop. We are an Official Rolex and Tudor Retailer and an authorised Rolex service centre.</p>
      </section>
      <StaffCards en />
      <section className="section section--sand">
        <div className="container">
          <ul className="services services--3">
            <li><span className="label">In the store</span><h3>Sales advisers</h3><p>Advice on watches and jewellery, in peace and quiet and without obligation.</p></li>
            <li><span className="label">In the workshop</span><h3>Watchmakers</h3><p>Service and repair of watches in our own workshop.</p></li>
            <li><span className="label">In the workshop</span><h3>Goldsmiths</h3><p>Cleaning, resizing and repair of jewellery.</p></li>
          </ul>
        </div>
      </section>
      <section className="section" aria-labelledby="history">
        <div className="container">
          <div className="section-head"><div><span className="label">History</span><h2 id="history">Our history</h2><p className="lead">{kapitler[0].en.text}</p></div></div>
          <ol className="timeline timeline--text">
            {kapitler.slice(1).map((c) => (
              <li key={c.id ?? c.year}>
                <span className="year">{c.year}</span>
                <div><h3>{c.en.title}</h3><p>{c.en.text}</p></div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c.img ? <img className="timeline__photo" src={c.img} alt={c.alt?.en ?? ""} loading="lazy" decoding="async" /> : <span />}
              </li>
            ))}
          </ol>
          <TimelineLine />
        </div>
      </section>
      <VisitBlock />
    </>
  );
}
