import { daAlternates } from "@/data/en";
import Link from "@/lib/next/link";
import { Breadcrumbs, JsonLd } from "@/components/Seo";
import { OpenNow } from "@/components/OpeningToday";
import { business, SITE_URL } from "@/lib/site";
import { ServicePrices } from "@/components/StoreContent";
export const metadata = {
    title: "Urmager og service i Aarhus – reparation af ure og smykker",
    description: "Certificerede urmagere og guldsmede på Skt. Clemens Torv i Aarhus. Service og reparation af ure, 2 års garanti og kun originale dele. Smykkeservice, perlekæder og omsmeltning af guld. Autoriseret Rolex-servicecenter.",
    alternates: daAlternates("/service"),
};
const WORKSHOP = "/billeder/pics/Service_billede_forside.webp";
const TEAM_IMG = "/billeder/pics/Bundslider_Knud-Pedersen_11.jpg";
// Officielt Rolex-billede: vises uændret og uden effekter
const ROLEX_SERVICE_IMG = "/billeder/pics/Rolex/v7images/discover-rolex-page-assets/discover-rolex-page-assets-landscape/keep-exploring-landscape/rolex-keep-exploring-servicing-2234_rolex-sav_retailers_176_controle-final_mise_heure_v2-landscape.jpg";
const facts = [
    { n: "4 år", t: "urmageruddannelse og løbende efteruddannelse" },
    { n: "2 år", t: "garanti på reparationen" },
    { n: "100 %", t: "originale reservedele" },
];
const watchServices = [
    { t: "Fuld service og eftersyn", d: "Uret skilles ad, renses, smøres og justeres, så alle funktioner virker, og det går præcist." },
    { t: "Reparation", d: "Vi finder fejlen og skifter slidte dele ud med originale dele fra producenten." },
    { t: "Vandtæthedstest", d: "Vi tester, om uret stadig holder tæt, og skifter pakninger efter behov." },
    { t: "Batteri, glas og lænke", d: "Batteriskift, nyt glas og justering af lænken. Mindre opgaver klarer vi ofte, mens du venter." },
    { t: "Renovering af ældre ure", d: "Har uret ligget i skuffen i mange år, giver vi gerne en pris på at sætte det i stand igen." },
];
const jewelServices = [
    { t: "Eftersyn og rensning", d: "Vi renser smykket og kontrollerer, at fx diamanterne sidder, som de skal." },
    { t: "Ringe og reparation", d: "Størrelsesændring af ringe, rhodinering og reparation af dine egne smykker." },
    { t: "Omtrækning af perlekæder", d: "Ny tråd og en knude mellem hver perle, så kæden holder i mange år igen." },
    { t: "Nyt smykke af gammelt guld", d: "Arvestykker og gammelt guld kan omsmeltes og blive til et personligt designet smykke." },
];
const certified = [
    { n: "Rolex", href: "/rolex/servicing" },
    { n: "Tudor", href: "/maerker/tudor" },
    { n: "Omega", href: "/maerker/omega" },
    { n: "Breitling", href: "/maerker/breitling" },
    { n: "Glashütte Original", href: "/maerker/glashutte-original" },
    { n: "Longines", href: "/maerker/longines" },
    { n: "Grand Seiko", href: "/maerker/grand-seiko" },
    { n: "TAG Heuer", href: "/maerker/tag-heuer" },
    { n: "Montblanc", href: "/maerker/montblanc" },
];
const steps = [
    { t: "Book eller kom forbi", d: "Du kan altid aflevere i butikken. Booker du en tid, sidder en urmager eller guldsmed klar til dig." },
    { t: "Vurdering og pris", d: "Vi undersøger uret eller smykket og giver dig et prisoverslag. Vi går først i gang, når du har sagt ja." },
    { t: "Arbejdet", d: "Arbejdet udføres på vores eget værksted efter producentens procedurer, og uret bliver testet bagefter." },
    { t: "Afhentning", d: "Du får besked, når det er klar. Reparationen har 2 års garanti." },
];
const faq = [
    { q: "Hvad koster en service?", a: "Det afhænger af ur, mærke og opgave. Du får altid et prisoverslag, før vi går i gang, så der kommer ingen overraskelser." },
    { q: "Hvor lang tid tager det?", a: "Mindre opgaver som batteriskift og justering af lænke klarer vi ofte, mens du venter. Ved en fuld service eller reparation fortæller vi dig den forventede tid, når du afleverer uret." },
    { q: "Hvor ofte skal mit ur have service?", a: "Det afhænger af uret og af, hvordan du bruger det. Ligesom en bil har et ur godt af et eftersyn med jævne mellemrum. Vi fortæller dig gerne, hvad producenten anbefaler for netop dit ur." },
    { q: "Hvilken garanti får jeg?", a: "Vi giver 2 års garanti på reparationen, og vi bruger udelukkende originale dele, når slidte dele skal skiftes." },
    { q: "Kan I servicere ure af mærker, I ikke forhandler?", a: "Ja, i mange tilfælde. Vi udfører service på ure fra en række internationalt kendte mærker i samarbejde med de enkelte producenter. Spørg os, så ser vi på dit ur." },
    { q: "Skal jeg bestille tid?", a: `Det er ikke nødvendigt, men med en tid sidder en fagperson klar til dig. Du kan bestille en tid mindst 24 timer frem eller ringe på ${business.phone}.` },
];
export default function Service() {
    return (<>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Service", serviceType: "Urmager og guldsmed", provider: { "@id": `${SITE_URL}/#store` }, areaServed: "Aarhus" }}/>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }}/>
      <div className="container"><Breadcrumbs items={[{ name: "Service & reparation", href: "/service" }]}/></div>

      <section className="container svc-hero">
        <div className="svc-hero__text page-head">
          <span className="label">Værkstedet på Skt. Clemens Torv</span>
          <h1>Service og reparation af ure og smykker</h1>
          <p className="lead">Dit ur får en længere levetid i hænderne på vores faguddannede urmagere. Vi er certificerede til at servicere de mærker, vi fører, og vi er autoriseret Rolex-servicecenter.</p>
          <p className="btn-row"><Link className="btn" href="/book-tid?formaal=service">Book tid til service</Link><a className="btn btn--outline" href={`tel:${business.phoneE164}`}>Ring {business.phone}</a></p>
          <OpenNow className="svc-hero__open"/>
        </div>
        <div className="svc-hero__media"><img src={WORKSHOP} alt="Urmager ved arbejdsbordet i Knud Pedersens værksted" width={960} height={626} loading="eager" fetchPriority="high"/></div>
      </section>

      <section className="container"><ul className="svc-facts">{facts.map((f) => <li key={f.n}><strong>{f.n}</strong><span>{f.t}</span></li>)}</ul></section>

      <section className="section section--sand" id="ydelser">
        <div className="container">
          <div className="section-head"><div><span className="label">Ydelser</span><h2>Det hjælper vi med</h2></div></div>
          <div className="svc-cols">
            <div>
              <h3 className="svc-cols__h">Ure</h3>
              <ul className="svc-list">{watchServices.map((s) => <li key={s.t}><h4>{s.t}</h4><p>{s.d}</p></li>)}</ul>
            </div>
            <div>
              <h3 className="svc-cols__h">Smykker</h3>
              <ul className="svc-list">{jewelServices.map((s) => <li key={s.t}><h4>{s.t}</h4><p>{s.d}</p></li>)}</ul>
              <p className="svc-cols__more"><Link className="link-arrow" href="/book-tid?formaal=smykker">Book tid hos guldsmeden</Link></p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head"><div><span className="label">Certificeret service</span><h2>Vi er certificerede til at servicere</h2></div></div>
          <ul className="svc-brands">{certified.map((b) => <li key={b.n}><Link href={b.href}>{b.n}</Link></li>)}</ul>
          <p className="muted svc-brands__note">Vi servicerer også ure fra en række andre internationalt kendte mærker i samarbejde med producenterne.</p>
        </div>
      </section>

      <section className="section section--white" id="proces">
        <div className="container">
          <div className="section-head"><div><span className="label">Forløbet</span><h2>Sådan foregår det</h2></div></div>
          <ol className="steps steps--list svc-steps">
            {steps.map((s, i) => <li key={s.t}><span className="svc-steps__n">{i + 1}</span><h3>{s.t}</h3><p>{s.d}</p></li>)}
          </ol>
        </div>
      </section>

      <ServicePrices />
      <section className="section section--sand">
        <div className="container svc-price">
          <div className="svc-price__media"><img src={TEAM_IMG} alt="Medarbejderne hos Knud Pedersen på Skt. Clemens Torv" width={320} height={360} loading="lazy" decoding="async"/></div>
          <div>
            <span className="label">Pris</span>
            <h2>Altid et prisoverslag først</h2>
            <p className="muted">Prisen afhænger af ur, mærke og opgave. Du får et prisoverslag, før vi går i gang, og vi går først i gang, når du har sagt ja.</p>
          </div>
          <div>
            <span className="label">Derfor service</span>
            <h2>Et ur har brug for eftersyn</h2>
            <p className="muted">Ligesom en bil har et ur godt af et eftersyn med jævne mellemrum. Et professionelt eftersyn sikrer, at alle funktioner virker, og er med til at bevare værdien af dit ur.</p>
          </div>
        </div>
      </section>

      <section className="section section--dark">
        <div className="container split split--rev">
          <div className="split__media rx"><img src={ROLEX_SERVICE_IMG} alt="Rolex-urmager ved det afsluttende eftersyn" width={600} height={400} loading="lazy" decoding="async"/></div>
          <div className="split__text">
            <span className="label label--brass">Rolex</span>
            <h2>Autoriseret Rolex-servicecenter</h2>
            <p>Vores Rolex-oplærte urmagere servicerer dit Rolex-ur efter Rolex’ egne standarder. Læs om Rolex’ serviceeftersyn i Rolex-sektionen.</p>
            <p><Link className="btn btn--light" href="/rolex/servicing">Serviceeftersyn af Rolex</Link></p>
          </div>
        </div>
      </section>

      <section className="section" id="spoergsmaal">
        <div className="container svc-faq">
          <div className="section-head"><div><span className="label">Spørgsmål og svar</span><h2>Det bliver vi ofte spurgt om</h2></div></div>
          <div className="svc-faq__list">
            {faq.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}
          </div>
        </div>
      </section>

      <section className="section section--white">
        <div className="container svc-cta">
          <div>
            <span className="label">Book en tid</span>
            <h2>Skal vi se på dit ur eller smykke?</h2>
            <p className="muted">Bestil en tid mindst 24 timer frem, så sidder en fagperson klar. Du kan også bare komme forbi butikken eller skrive til os.</p>
          </div>
          <p className="btn-row"><Link className="btn" href="/book-tid?formaal=service">Book tid til service</Link><Link className="btn btn--outline" href="/kontakt">Skriv til os</Link></p>
        </div>
      </section>
    </>);
}
