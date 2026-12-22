import { daAlternates } from "@/data/en";
import TimelineLine from "@/components/TimelineLine";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Seo";
import { historie } from "@/data/indhold";
import { business } from "@/lib/site";
import { StaffCards } from "@/components/StoreContent";

export const metadata: Metadata = {
  title: "Om Knud Pedersen – ur- og smykkeforretning i Aarhus",
  description: "Knud Pedersens historie fra grundlæggelsen i Vestergade i 1887 til Skt. Clemens Torv i dag, vores værksted og ledige stillinger.",
  alternates: daAlternates("/om-os"),
};

export default function OmOs() {
  const [intro, ...ch] = historie();
  return (
    <>
      <div className="container"><Breadcrumbs items={[{ name: "Om os", href: "/om-os" }]} /></div>
      <section className="container page-head">
        <span className="label">Om Knud Pedersen</span>
        <h1>Ure og smykker på Skt. Clemens Torv</h1>
        <p className="lead">Knud Pedersen blev grundlagt i Vestergade i 1887 og kom til Clemens Torv i 1967. I dag er vi en ur- og smykkeforretning i Aarhus midtby med eget værksted, officiel Rolex- og Tudor-forhandler og autoriseret Rolex-servicecenter.</p>
      </section>

      <section className="section" aria-labelledby="historie">
        <div className="container">
          <div className="section-head"><div><span className="label">Historie</span><h2 id="historie">Vores historie</h2><p className="lead">{intro.da.text}</p></div></div>
          <ol className="timeline timeline--text">
            {ch.map((c) => (
              <li key={c.id ?? c.year}>
                <span className="year">{c.year}</span>
                <div><h3>{c.da.title}</h3><p>{c.da.text}</p></div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c.img ? <img className="timeline__photo" src={c.img} alt={`Knud Pedersen, ${c.da.title} ${c.year}`} loading="eager" /> : <span />}
              </li>
            ))}
          </ol>
          <TimelineLine />
        </div>
      </section>

      <StaffCards />
      <section className="section section--sand" id="hold">
        <div className="container">
          <div className="section-head"><div><span className="label">Holdet</span><h2>Mød os</h2><p className="muted">Salgsrådgivere, urmagere og guldsmede under samme tag. Kom forbi butikken og sig hej.</p></div></div>
          <ul className="services services--3">
            {[["Salgsrådgiver", "Rådgivning om ure og smykker, i ro og mag og uden forpligtelser."], ["Urmager", "Service og reparation af ure i vores eget værksted."], ["Guldsmed", "Rensning, tilpasning og reparation af smykker."]].map(([r, t]) => <li key={r}><span className="label">{r}</span><h3>{r === "Salgsrådgiver" ? "I butikken" : "I værkstedet"}</h3><p>{t}</p></li>)}
          </ul>
        </div>
      </section>

      <section className="section" id="vaerksted">
        <div className="container split">
          <div className="split__media">{/* [Foto fra værkstedet] */}<div className="type-panel" aria-hidden="true"><small>Værkstedet</small><span>Urmagere og guldsmede under samme tag</span></div></div>
          <div className="split__text">
            <span className="label">Værkstedet</span>
            <h2>Eget værksted</h2>
            <p>Vores faguddannede urmagere og guldsmede servicerer og reparerer ure og smykker i huset.</p>
            <p><Link className="link-arrow" href="/service">Service og reparation</Link></p>
          </div>
        </div>
      </section>

      <section className="section section--white" id="job">
        <div className="container container--narrow center">
          <span className="label">Job</span>
          <h2>Arbejd hos os</h2>
          <p>Uopfordrede ansøgninger er velkomne på <a href={`mailto:${business.email}`}>{business.email}</a>.</p>
        </div>
      </section>
    </>
  );
}
