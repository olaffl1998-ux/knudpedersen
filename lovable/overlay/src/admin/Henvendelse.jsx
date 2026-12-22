import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { FORMAAL } from "@/data/formaal";
import { adminKald } from "@/lib/admin-fns";
import { hentHenvendelse } from "@/lib/booking-fns";
import { Historik, MailLog, NyBooking } from "./Booking";
import { SletForAltid } from "./SletForAltid";
import { tid } from "./navne";
import { kan } from "./session";
import { Besked, Felt, GemKnap, Vindue, data, useHandling } from "./ui";

export const TYPER = ["Kontakt", "Produktforespørgsel", "Brugt ur", "Service", "Rolex"];
export const STATUS = ["Ny", "I gang", "Venter på kunden", "Besvaret", "Lukket"];
export const farve = (s) => (s === "Ny" ? "ny" : s === "Besvaret" ? "ok" : s === "Spam" ? "fejl" : "x");

/** Det, der kan udfyldes på forhånd, når henvendelsen bliver til en booking */
const tilBooking = (x) => ({
  fra: x.id, name: x.navn, email: x.email, phone: x.telefon || "", subject: x.produkt || "", brand: x.type === "Rolex" ? "" : x.maerke || "", message: x.besked || "", note: x.note || "", ansvarlig: x.ansvarlig || "", lang: x.engelsk ? "en" : "da",
  purpose: x.type === "Rolex" ? "Køb af et Rolex-ur" : x.type === "Service" ? FORMAAL.find((f) => f.key === "service").da : x.type === "Brugt ur" || x.emne === "Ure" ? FORMAAL.find((f) => f.key === "ur").da : x.emne === "Smykker" ? "Smykker" : "Andet",
});

export function HenvendelseVindue({ id, mig, medarbejdere, bookere, mailOpsat, onLuk, onAendret }) {
  const [x, setX] = useState(null);
  const [galt, setGalt] = useState("");
  const [f, setF] = useState(null);
  const [slet, setSlet] = useState(false);
  const [book, setBook] = useState(false);
  const h = useHandling();
  const hent = useCallback(async () => {
    setGalt("");
    try { const d = data(await hentHenvendelse({ data: { id } })); if (d) { setX(d); setF({ status: d.status, ansvarlig: d.ansvarlig || "", note: d.note || "" }); } } catch (e) { setGalt(e.message || "Henvendelsen kunne ikke hentes."); }
  }, [id]);
  useEffect(() => { hent(); }, [hent]);
  if (!x) return <Vindue titel="Henvendelse" onLuk={onLuk}>{galt ? <Besked status={{ fejl: galt }} /> : <p role="status">Henter henvendelsen …</p>}<button type="button" className="a-knap a-knap--let" onClick={onLuk}>Luk</button></Vindue>;
  if (book) return <NyBooking mig={mig} medarbejdere={bookere} mailOpsat={mailOpsat} fra={tilBooking(x)} onLuk={() => setBook(false)} onOprettet={async (_, t) => { setBook(false); await hent(); onAendret(); h.setStatus({ ok: t }); }} />;
  const maa = kan(mig, x.omraade, "rediger"), ret = (k) => ({ value: f[k], disabled: !maa, onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const usendt = f.status !== x.status || f.ansvarlig !== (x.ansvarlig || "") || f.note !== (x.note || "");
  const gem = (nyt, ok) => h.koer(() => adminKald({ data: { fn: "adm_henvendelse_gem", args: { p_id: id, p_status: nyt.status, p_ansvarlig: nyt.ansvarlig || null, p_note: nyt.note, p_version: x.version } } }), { ok, efter: async () => { await hent(); onAendret(); } });
  const mailemne = x.engelsk ? "Your message to Knud Pedersen" : `Din henvendelse til Knud Pedersen${x.produkt ? `: ${x.produkt}` : ""}`;
  const booking = kan(mig, x.type === "Service" ? "bookinger_service" : "bookinger_salg", "opret");
  return (
    <Vindue titel={x.navn} onLuk={onLuk}>
      <p className="a-bk__linje"><span className={`a-status a-status--${farve(x.status)}`}>{x.status}</span><b>{x.type}</b><span>{tid(x.modtaget)}</span></p>
      <Besked status={h.status} />
      <div className="a-knapper a-bk__handling">
        {x.telefon && <a className="a-knap a-knap--let" href={`tel:${x.telefon.replace(/[^\d+]/g, "")}`}>Ring</a>}
        {x.email && <a className="a-knap a-knap--let" href={`mailto:${encodeURIComponent(x.email)}?subject=${encodeURIComponent(mailemne)}&body=${encodeURIComponent(`${x.engelsk ? "Dear" : "Hej"} ${x.navn}\n\n`)}`}>Skriv en mail</a>}
        {maa && booking && !x.booking && x.status !== "Spam" && <button type="button" className="a-knap a-knap--let" onClick={() => { h.setStatus(null); setBook(true); }}>Lav om til booking</button>}
        {x.booking && <Link className="a-knap a-knap--let" to="/admin/bookinger" search={{ vis: "liste", periode: "alle", id: x.booking }}>Se bookingen</Link>}
      </div>
      <dl className="a-data">
        {x.besked && <><dt>Besked</dt><dd className="a-tekst">{x.besked}</dd></>}
        <dt>Telefon</dt><dd>{x.telefon || "Ikke oplyst"}</dd>
        <dt>E-mail</dt><dd>{x.email || "Ikke oplyst"}</dd>
        {x.emne && <><dt>Emne</dt><dd>{x.emne}</dd></>}
        {x.produkt && <><dt>{x.type === "Brugt ur" ? "Ønsket model" : "Produkt"}</dt><dd>{x.vare ? <Link to="/admin/produkter/$nr" params={{ nr: String(x.vare.nr) }}>{x.produkt}</Link> : x.produkt}</dd></>}
        {(x.maerke || x.type === "Brugt ur") && <><dt>Mærke</dt><dd>{x.maerke || "Alle mærker"}</dd></>}
        {x.budget && <><dt>Budget</dt><dd>{x.budget}</dd></>}
        {x.engelsk && <><dt>Sprog</dt><dd>Kunden skriver engelsk</dd></>}
      </dl>
      <form onSubmit={(e) => { e.preventDefault(); gem(f, "Ændringerne er gemt."); }}>
        <div className="a-to">
          <Felt som="select" label="Status" {...ret("status")}>{[...new Set([...STATUS, x.status])].map((s) => <option key={s}>{s}</option>)}</Felt>
          <Felt som="select" label="Ansvarlig medarbejder" {...ret("ansvarlig")}><option value="">Ingen valgt</option>{medarbejdere.filter((m) => (x.type === "Service" ? m.service : m.salg) || m.id === x.ansvarlig).map((m) => <option key={m.id} value={m.id}>{m.navn}</option>)}</Felt>
        </div>
        <Felt som="textarea" label="Intern note" hjaelp="Kun personalet kan se noten. Den sendes aldrig til kunden." rows={3} maxLength={4000} {...ret("note")} />
        <div className="a-knapper">
          {maa && <GemKnap venter={h.venter} disabled={h.venter || !usendt}>Gem</GemKnap>}
          <button type="button" className="a-knap a-knap--let" onClick={onLuk}>Luk</button>
          {maa && (x.status === "Spam" ? <button type="button" className="a-link" disabled={h.venter} onClick={() => gem({ ...f, status: "Ny" }, "Henvendelsen er tilbage i listen.")}>Det er ikke spam</button> : <button type="button" className="a-link" disabled={h.venter} onClick={() => gem({ ...f, status: "Spam" }, "Henvendelsen er markeret som spam og skjult fra listen.")}>Markér som spam</button>)}
          {kan(mig, x.omraade, "slet") && !slet && <button type="button" className="a-link a-link--fare" onClick={() => setSlet(true)}>Slet</button>}
        </div>
        {slet && <SletForAltid id={id} h={h} efter={() => { onAendret(); onLuk(); }} onFortryd={() => setSlet(false)} />}
      </form>
      <MailLog mails={x.mails} />
      <Historik liste={x.historik} />
    </Vindue>
  );
}
