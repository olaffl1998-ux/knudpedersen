import { REVIEWS, REVIEW_SOURCE } from "@/data/reviews";

/** Ægte Google-anmeldelser med kilde og link. Skjult, indtil der er rigtige data i src/data/reviews.ts */
export default function Reviews({ en = false }: { en?: boolean }) {
  if (!REVIEWS.length || !REVIEW_SOURCE.url) return null;
  return (
    <section className="section" aria-labelledby="rv-h">
      <div className="container">
        <div className="section-head"><div><span className="label">{en ? "Reviews" : "Anmeldelser"}</span><h2 id="rv-h">{en ? "What our customers say" : "Det siger vores kunder"}</h2></div>
          <a className="link-arrow" href={REVIEW_SOURCE.url} target="_blank" rel="noopener">{en ? `All reviews on ${REVIEW_SOURCE.name}` : `Alle anmeldelser på ${REVIEW_SOURCE.name}`}</a></div>
        <div className="reviews">
          {REVIEWS.map((r) => (
            <figure key={r.name + r.date} className="review">
              {r.rating ? <p className="review__stars" aria-label={en ? `${r.rating} of 5 stars` : `${r.rating} af 5 stjerner`}>{"★".repeat(r.rating)}</p> : null}
              <blockquote>{r.text}</blockquote>
              <figcaption className="muted">{r.name}, <time>{r.date}</time> · <a href={r.url} target="_blank" rel="noopener">{REVIEW_SOURCE.name}</a></figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
