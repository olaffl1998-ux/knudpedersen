import Link from "next/link";
import { STORE_PHOTO } from "@/data/history";

/** Kompakt sektion lige under Rolex-banneret: ægte butiksfoto, "Aarhus siden 1887", én linje og to knapper */
export default function HomeIntro({ en = false }: { en?: boolean }) {
  return (
    <section className="hi" aria-labelledby="hi-h">
      <div className="container hi__in">
        <figure className="hi__photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={STORE_PHOTO.src} width={STORE_PHOTO.w} height={STORE_PHOTO.h} alt={en ? STORE_PHOTO.alt.en : STORE_PHOTO.alt.da} loading="eager" decoding="async" />
        </figure>
        <div className="hi__txt">
          <span className="label">{en ? "Aarhus since 1887" : "Aarhus siden 1887"}</span>
          <h1 id="hi-h" className="hi__h">{en ? "Knud Pedersen – watches and jewellery in Aarhus since 1887" : "Knud Pedersen – ure og smykker i Aarhus siden 1887"}</h1>
          <p className="hi__line">{en ? "Watches, jewellery and our own workshop on Skt. Clemens Torv, next to Aarhus Cathedral." : "Ure, smykker og eget værksted på Skt. Clemens Torv, lige ved Domkirken."}</p>
          <div className="btn-row">
            <Link className="btn" href={en ? "/en/book" : "/book-tid"}>{en ? "Book an appointment" : "Book tid"}</Link>
            <Link className="btn btn--outline" href={en ? "/en/watches" : "/ure"}>{en ? "See watches" : "Se ure"}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
