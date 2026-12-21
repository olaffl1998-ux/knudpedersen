import { SERVICE_PRICES, STAFF } from "@/data/storeContent";
import { formatPrice } from "@/lib/site";

/** "Fra"-priser på servicesiden. Skjult, indtil butikken har leveret priserne */
export function ServicePrices({ en = false }: { en?: boolean }) {
  if (!SERVICE_PRICES.length) return null;
  return (
    <section className="section section--white" aria-labelledby="sp-h">
      <div className="container container--narrow">
        <div className="section-head"><div><span className="label">{en ? "Prices" : "Priser"}</span><h2 id="sp-h">{en ? "Prices from" : "Priser fra"}</h2></div></div>
        <dl className="sp-list">
          {SERVICE_PRICES.map((p) => (
            <div key={p.da}><dt>{en ? p.en : p.da}{p.note && <small>{en ? p.note.en : p.note.da}</small>}</dt><dd>{en ? "from" : "fra"} {formatPrice(p.from)}</dd></div>
          ))}
        </dl>
        <p className="muted">{en ? "You always get a quote before we start." : "Du får altid et prisoverslag, før vi går i gang."}</p>
      </div>
    </section>
  );
}

/** Medarbejderkort med navn, foto og rolle på "Om os". Skjult, indtil butikken har leveret indholdet */
export function StaffCards({ en = false }: { en?: boolean }) {
  if (!STAFF.length) return null;
  return (
    <section className="section" aria-labelledby="staff-h">
      <div className="container">
        <div className="section-head"><div><span className="label">{en ? "The team" : "Holdet"}</span><h2 id="staff-h">{en ? "Meet the team" : "Mød holdet"}</h2></div></div>
        <ul className="staff">
          {STAFF.map((s) => (
            <li key={s.name}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.photo} alt={s.name} loading="lazy" decoding="async" width={480} height={600} />
              <h3>{s.name}</h3>
              <p>{en ? s.role.en : s.role.da}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
