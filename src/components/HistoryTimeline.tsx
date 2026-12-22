import Link from "next/link";
import { historie } from "@/data/indhold";
import TimelineLine from "./TimelineLine";

/** Tidslinje 1887–2019 med butikkens egne tekster og arkivfotos fra "Om os" */
export default function HistoryTimeline({ en = false }: { en?: boolean }) {
  const kapitler = historie();
  return (
    <section className="ht" aria-labelledby="ht-h">
      <div className="container">
        <div className="ht__head">
          <span className="label">{en ? "Our history" : "Vores historie"}</span>
          <h2 id="ht-h">{en ? "Part of Aarhus since 1887" : "En del af Aarhus siden 1887"}</h2>
        </div>
        <ol className="ht__list" aria-label={`${en ? "Timeline" : "Tidslinje"} ${kapitler[0].year}–${kapitler[kapitler.length - 1].year}`}>
          {kapitler.map((c) => {
            const t = en ? c.en : c.da;
            return (
              <li key={c.id ?? c.year} className="ht__item">
                <span className="ht__media">
                  {c.img
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={c.img} alt={c.alt ? (en ? c.alt.en : c.alt.da) : ""} loading="lazy" decoding="async" />
                    : <span className="ht__type" aria-hidden="true">{c.year === "1887" ? <>Vestergade<br />15-17</> : t.title}</span>}
                </span>
                <span className="ht__year">{c.year}</span>
                <h3 className="ht__title">{t.title}</h3>
                <p className="ht__text">{t.short}</p>
              </li>
            );
          })}
        </ol>
        <TimelineLine />
        <p className="ht__more"><Link className="link-arrow" href={en ? "/en/about" : "/om-os"}>{en ? "Read the full story" : "Læs hele historien"}</Link></p>
      </div>
    </section>
  );
}
