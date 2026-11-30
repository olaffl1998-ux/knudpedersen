import Link from "next/link";
import { showroomBrands, zoneLabels, type ShowroomZone } from "@/data/brands";

/** Forsidens mærkeoversigt: Rolex- og Tudor-plaketter øverst, derefter ure og smykker i et grid */
export default function BrandOverview({ plaque }: { plaque: string }) {
  return (
    <section className="hp-section showroom" aria-labelledby="maerker-h">
      <div className="container">
        <div className="hp-head hp-head--center">
          <span className="label">Mærker</span>
          <h2 id="maerker-h">{showroomBrands.length} mærker under ét tag</h2>
          <Link className="link-arrow" href="/maerker">Alle mærker</Link>
        </div>
        <div className="showroom__list">
          <ul className="brand-official">
            <li><Link href="/rolex/discover" aria-label="Rolex, officiel forhandler">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={plaque} alt="Officiel Rolex-forhandler" width={120} height={60} /></Link></li>
            <li><Link href="/maerker/tudor" className="brand-official__tudor"><strong>Tudor</strong><small>Officiel forhandler</small></Link></li>
          </ul>
          {(["ure", "smykker"] as ShowroomZone[]).map((z) => (
            <div key={z} className="brand-group">
              <span className="label">{zoneLabels[z]}</span>
              <ul className="hp-brand-grid">
                {showroomBrands.filter((b) => b.zone === z).map((b) => (
                  <li key={b.slug}><Link href={b.href}><span className="bn">{b.name}</span><span className="ba" aria-hidden="true">→</span></Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
