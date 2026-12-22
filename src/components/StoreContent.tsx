import { medarbejdere, servicepriser } from "@/data/indhold";
import { formatPrice } from "@/lib/site";

/** "Fra"-priser på servicesiden. Vises kun, når der er offentliggjort mindst én pris i admin */
export function ServicePrices({ en = false }: { en?: boolean }) {
  const priser = servicepriser(en);
  if (!priser.length) return null;
  return (
    <section className="section section--white" aria-labelledby="sp-h">
      <div className="container container--narrow">
        <div className="section-head"><div><span className="label">{en ? "Prices" : "Priser"}</span><h2 id="sp-h">{en ? "Prices from" : "Priser fra"}</h2></div></div>
        <dl className="sp-list">
          {priser.map((p) => (
            <div key={p.id}><dt>{p.navn}{p.note && <small>{p.note}</small>}</dt><dd>{en ? "from" : "fra"} {formatPrice(p.fra)}</dd></div>
          ))}
        </dl>
        <p className="muted">{en ? "You always get a quote before we start." : "Du får altid et prisoverslag, før vi går i gang."}</p>
      </div>
    </section>
  );
}

const forbogstaver = (navn: string) => navn.split(/\s+/).filter(Boolean).map((x) => x[0]).filter((_, i, a) => i === 0 || i === a.length - 1).join("").toUpperCase();
/** Medarbejderkort på "Om os". Vises kun, når mindst én medarbejder er offentliggjort i admin */
export function StaffCards({ en = false }: { en?: boolean }) {
  const hold = medarbejdere(en);
  if (!hold.length) return null;
  return (
    <section className="section" aria-labelledby="staff-h">
      <div className="container">
        <div className="section-head"><div><span className="label">{en ? "The team" : "Holdet"}</span><h2 id="staff-h">{en ? "Meet the team" : "Mød holdet"}</h2></div></div>
        <ul className="staff">
          {hold.map((s) => (
            <li key={s.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {s.foto ? <img src={s.foto} alt={s.navn} loading="lazy" decoding="async" width={480} height={600} /> : <span className="staff__tom" aria-hidden="true">{forbogstaver(s.navn)}</span>}
              <h3>{s.navn}</h3>
              <p>{s.rolle}</p>
              {s.tekst && <p className="staff__tekst">{s.tekst}</p>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
