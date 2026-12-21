import Link from "next/link";
import { OpenNow } from "@/components/OpeningToday";
import { business } from "@/lib/site";
import Hours, { SpecialHours } from "@/components/Hours";
import { MapEmbed } from "@/components/Consent";

/** Adresse, åbningstider, kort og booking på engelsk */
export default function VisitBlock() {

  return (
    <section className="section section--sand" id="book" aria-labelledby="visit-h">
      <div className="container split">
        <div className="split__text">
          <span className="label">Visit us</span>
          <h2 id="visit-h">In the heart of Aarhus</h2>
          <p>You will find us on Skt. Clemens Torv, right next to Aarhus Cathedral. Drop in, or book an appointment so we can set time aside and have your pieces ready when you arrive.</p>
          <OpenNow en />
          <address style={{ fontStyle: "normal" }}>
            <strong>{business.name}</strong><br />{business.street}<br />{business.postalCode} {business.city}, Denmark<br />
            <a href={`tel:${business.phoneE164}`}>+45 {business.phone}</a> · <a href={`mailto:${business.email}`}>{business.email}</a>
          </address>
          <Hours en />
          <SpecialHours en />
          <div className="btn-row">
            <Link className="btn" href="/en/book">Book an appointment</Link>
            <a className="btn btn--outline" href={`tel:${business.phoneE164}`}>Call +45 {business.phone}</a>
          </div>
        </div>
        <div className="split__media en-map">
          <MapEmbed query={`${business.name}, ${business.street}, ${business.postalCode} ${business.city}`} label="Map: Knud Pedersen in Aarhus" />
        </div>
      </div>
    </section>
  );
}
