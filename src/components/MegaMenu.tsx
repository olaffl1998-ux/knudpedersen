"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { business } from "@/lib/site";
import { watchCategories, jewelleryCategories } from "@/data/categories";
import { jewelleryBrandList } from "@/data/jewellery";
import { nonRolexBrands } from "@/data/catalog";
import { PENS_DA, pensLive } from "@/data/pens";
import { harNyheder } from "@/data/indhold";
import { todayText } from "./OpeningToday";

/**
 * Undermenuerne i den danske hovedmenu. Alle fem er bygget ens: overskrift, links i samme skrift og ét felt til højre.
 * Billederne er små udgaver af butikkens egne produktbilleder (public/billeder/menu), så menuen er der med det samme.
 */
type L = { href: string; label: string };
const PIC = "/billeder/menu/";

export const SMYKKE_FLISER: (L & { img: string })[] = [
  ...jewelleryCategories.filter((c) => c.slug !== "manchetknapper").map((c) => ({ href: `/smykker/${c.slug}`, label: c.label, img: c.slug })),
  { href: "/vielsesringe", label: "Vielsesringe", img: "vielsesringe" },
  { href: "/smykker/manchetknapper", label: "Manchetknapper", img: "manchetknapper" },
];
export const SMYKKE_MAERKER: L[] = ["georg-jensen", "chopard", "gucci", "marselis"].flatMap((s) => { const b = jewelleryBrandList.find((x) => x.slug === s); return b ? [{ href: `/smykker/${b.slug}`, label: b.name }] : []; });
export const URMAERKER: L[] = nonRolexBrands.filter((b) => b.slug !== "tudor").map((b) => ({ href: `/maerker/${b.slug}`, label: b.name })).sort((a, b) => a.label.localeCompare(b.label, "da"));
const POPULAERE: L[] = ["tudor", "omega", "breitling", "grand-seiko", "tag-heuer", "longines"].flatMap((s) => { const b = nonRolexBrands.find((x) => x.slug === s); return b ? [{ href: `/maerker/${b.slug}`, label: b.name }] : []; });
export const URE: L[] = [{ href: "/ure", label: "Alle ure" }, ...watchCategories.map((c) => ({ href: `/ure/${c.slug}`, label: c.label })), { href: "/brugte-ure", label: "Brugte ure" }];

const Liste = ({ links, onVis }: { links: L[]; onVis?: (l: L) => void }) => (
  <ul>{links.map((l) => <li key={l.href + l.label}><Link href={l.href} onMouseEnter={onVis && (() => onVis(l))} onFocus={onVis && (() => onVis(l))}>{l.label}</Link></li>)}</ul>
);
const Kol = ({ titel, links, alle }: { titel: string; links: L[]; alle?: L }) => (
  <div><h2>{titel}</h2><Liste links={links} />{alle && <Alle {...alle} />}</div>
);
const Alle = ({ href, label }: L) => <Link className="mega__alle" href={href}>{label} <span aria-hidden="true">→</span></Link>;

/** Billedfliser: bruges i smykkemenuen, uremenuen og mobilmenuen */
export function Fliser({ fliser, cls }: { fliser: (L & { img: string })[]; cls?: string }) {
  return (
    <ul className={`mega-fliser${cls ? ` ${cls}` : ""}`}>
      {fliser.map((f) => (
        <li key={f.href}><Link href={f.href}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <span className="mega-fliser__b"><img src={`${PIC}${f.img}.webp`} alt="" width={440} height={440} decoding="async" /></span>
          <span>{f.label}</span>
        </Link></li>
      ))}
    </ul>
  );
}

/** Butikkens adresse og dagens åbningstid. Bruges til højre i Service og Om os */
function Besoeg({ bog }: { bog: L }) {
  return (
    <div className="mega__kort">
      <strong>Besøg os</strong>
      <p>{business.street}, {business.postalCode} {business.city}<br /><span suppressHydrationWarning>{todayText()}</span></p>
      <p><a href={`tel:${business.phoneE164}`}>Ring {business.phone}</a><br /><Link href="/kontakt">Kontakt og åbningstider</Link></p>
      <Link className="btn" href={bog.href}>{bog.label}</Link>
    </div>
  );
}

const billedeAf = (l: L) => l.href.replace("/maerker/", "maerke-").replace("/smykker/", "smykke-");
/** Mærker uden et produktbillede. Her bliver det forrige billede stående */
const UDEN_BILLEDE = ["maerke-ole-mathiesen"];

function Maerker() {
  const [vist, setVist] = useState<L>(() => URMAERKER.find((l) => l.href.endsWith("/omega")) ?? URMAERKER[0]);
  const vis = (l: L) => { if (!UDEN_BILLEDE.includes(billedeAf(l))) setVist(l); };
  // De andre billeder hentes, så snart menuen er åben, så skiftet er med det samme
  useEffect(() => { for (const l of [...URMAERKER, ...SMYKKE_MAERKER]) if (!UDEN_BILLEDE.includes(billedeAf(l))) new Image().src = `${PIC}${billedeAf(l)}.webp`; }, []);
  return (
    <>
      <div className="mega__kol mega__kol--4">
        <Kol titel="Officiel forhandler" links={[{ href: "/rolex/discover", label: "Rolex" }, { href: "/maerker/tudor", label: "Tudor" }]} />
        <div className="mega__to"><h2>Ure</h2><Liste links={URMAERKER} onVis={vis} /></div>
        <div>
          <h2>Smykker</h2><Liste links={SMYKKE_MAERKER} onVis={vis} />
          {pensLive() && <><h2 className="mega__under">Skriveredskaber</h2><Liste links={[{ href: PENS_DA, label: "Montblanc penne og tilbehør" }]} /></>}
          <Alle href="/maerker" label="Se alle mærker" />
        </div>
      </div>
      <Link className="mega__vis" href={vist.href} tabIndex={-1} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${PIC}${billedeAf(vist)}.webp`} alt="" width={440} height={440} />
        <span>{vist.label}</span>
      </Link>
    </>
  );
}

/** onValg lukker menuen, når der vælges et link (også til et sted på den side, man allerede står på) */
export default function MegaMenu({ id, onClose, onValg }: { id: string; onClose: () => void; onValg: () => void }) {
  let body: React.ReactNode = null;
  if (id === "ure") body = (
    <>
      <div className="mega__kol">
        <div className="mega__to"><h2>Ure</h2><Liste links={URE} /></div>
        <Kol titel="Populære mærker" links={POPULAERE} alle={{ href: "/maerker", label: "Se alle mærker" }} />
        <Kol titel="Rolex" links={[{ href: "/rolex/discover", label: "Udforsk Rolex" }, { href: "/rolex/watches", label: "Rolex-ure" }, { href: "/rolex/new-watches", label: "Nye Rolex-ure" }]} />
      </div>
      <Fliser fliser={[{ href: "/ure/herreure", label: "Herreure", img: "herreure" }, { href: "/ure/dameure", label: "Dameure", img: "dameure" }]} cls="mega-fliser--to" />
    </>
  );
  if (id === "smykker") body = (
    <>
      <Fliser fliser={SMYKKE_FLISER} />
      <div className="mega__bund">
        <div><h2>Mærker</h2><Liste links={SMYKKE_MAERKER} /></div>
        <div><h2>Service</h2><Liste links={[{ href: "/service#ydelser", label: "Reparation og omtrækning af perlekæder" }, { href: "/book-tid?formaal=vielsesringe", label: "Book tid til vielsesringe" }]} /></div>
        <Alle href="/smykker" label="Se alle smykker" />
      </div>
    </>
  );
  if (id === "maerker") body = <Maerker />;
  if (id === "service") body = (
    <>
      <div className="mega__kol">
        <Kol titel="Service" links={[{ href: "/service", label: "Service og reparation" }, { href: "/service#proces", label: "Sådan foregår det" }, { href: "/service#spoergsmaal", label: "Spørgsmål og svar" }]} />
        <Kol titel="Vi hjælper med" links={[{ href: "/service#ydelser", label: "Ure" }, { href: "/service#ydelser", label: "Smykker og perlekæder" }]} />
        <Kol titel="Rolex" links={[{ href: "/rolex/servicing", label: "Rolex-serviceeftersyn" }, { href: "/rolex/knud-pedersen", label: "Rolex hos Knud Pedersen" }]} />
      </div>
      <Besoeg bog={{ href: "/book-tid?formaal=service", label: "Book tid til service" }} />
    </>
  );
  if (id === "om-os") body = (
    <>
      <div className="mega__kol">
        <Kol titel="Om Knud Pedersen" links={[{ href: "/om-os", label: "Vores historie" }, { href: "/om-os#vaerksted", label: "Værkstedet" }, { href: "/om-os#job", label: "Job hos os" }, ...(harNyheder() ? [{ href: "/nyheder", label: "Nyheder" }] : [])]} />
        <Kol titel="Rolex" links={[{ href: "/rolex/knud-pedersen", label: "Rolex hos Knud Pedersen" }]} />
        <Kol titel="Mere" links={[{ href: "/oenskeliste", label: "Ønskeliste" }, { href: "/sammenlign", label: "Sammenlign ure" }, { href: "/handelsbetingelser", label: "Handelsbetingelser" }]} />
      </div>
      <Besoeg bog={{ href: "/book-tid", label: "Book tid" }} />
    </>
  );
  return (
    <div className={`mega mega--${id}`} id={`mega-${id}`} onKeyDown={(e) => e.key === "Escape" && onClose()} onClick={(e) => (e.target as HTMLElement).closest("a") && onValg()}>
      <div className="container mega__in">{body}</div>
    </div>
  );
}
