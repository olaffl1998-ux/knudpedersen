import { nyheder } from "@/data/indhold";
import { fmtDate } from "@/data/hours";
import Newsletter from "./Newsletter";

/** Nyhederne fra admin, de nyeste først. Billeder vises i fuld størrelse uden ændringer */
export default function NewsList({ en = false }: { en?: boolean }) {
  const liste = nyheder(en);
  if (!liste.length) return (
    <div className="news-empty"><p>{en ? "There is no news right now. Sign up for the newsletter to hear from us first." : "Der er ingen nyheder lige nu. Tilmeld dig nyhedsbrevet, så hører du først fra os."}</p><div className="news-empty__form"><Newsletter id="nyheder-nyhedsbrev" /></div></div>
  );
  return (
    <div className="news-grid">
      {liste.map((n) => (
        <article key={n.id} className={`news-card${n.billede ? "" : " news-card--plain"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {n.billede && <img src={n.billede} alt={n.alt} loading="eager" decoding="async" />}
          <div className="news-card__body">
            <time dateTime={n.dato}>{fmtDate(n.dato, en, { year: true })}</time>
            <h2 className="news-card__h">{n.titel}</h2>
            {n.tekst.split(/\n{2,}/).map((a, i) => <p key={i} className="news-card__p">{a}</p>)}
          </div>
        </article>
      ))}
    </div>
  );
}
