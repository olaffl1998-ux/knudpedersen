import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { MonthCalendar } from "@/components/MonthCalendar";
import { FORMAAL } from "@/data/formaal";
import { fmtDate, fmtKl, fmtTime } from "@/data/hours";
import { flytBooking, gemBooking, hentBooking, hentLedige, opretBooking, saetStatus } from "@/lib/booking-fns";
import { SletForAltid } from "./SletForAltid";
import { tid } from "./navne";
import { kan } from "./session";
import { Besked, Felt, GemKnap, Vindue, data, useHandling } from "./ui";

export const farve = (s) => (s === "Ny" ? "ny" : s === "Bekræftet" ? "ok" : s === "Udeblevet" ? "fejl" : "x");
export const erService = (t) => /(service|reparation|repair)/i.test(t || "");
const ROLEX = ["Køb af et Rolex-ur", "Se et bestemt Rolex-ur", "Serviceeftersyn af mit Rolex"];
const MAIL = { sendt: " Kunden har fået en mail.", "ikke sendt": " Kunden har ikke fået en mail. Ring eller skriv til kunden.", ingen: "" };
/** Beskeder og historik, ens for bookinger og henvendelser */
export const MailLog = ({ mails }) => <section className="a-bk__log"><h3>Beskeder til kunde og butik</h3>
  {mails.length ? <ul className="a-liste">{mails.map((m) => <li key={m.id}><span className="a-bryd"><b>{m.type}</b><small>{m.til} · {tid(m.tid)}</small></span><span className={`a-status a-status--${m.status === "sendt" ? "ok" : m.status === "fejlede" ? "fejl" : "x"}`}>{m.status}</span></li>)}</ul> : <p className="a-graa">Der er ingen beskeder endnu.</p>}
</section>;
export const Historik = ({ liste }) => <details className="a-bk__log"><summary>Historik</summary>
  {liste.length ? <ul className="a-historik">{liste.map((r) => <li key={r.id}><p>{HIST[r.handling]?.(r) ?? r.handling}</p><small>{r.bruger || "Hjemmesiden"} · {tid(r.tid)}</small></li>)}</ul> : <p className="a-graa">Der er ingen ændringer endnu.</p>}
</details>;
const slut = (t, v) => { const m = +t.slice(0, 2) * 60 + +t.slice(3) + v; return `${String(Math.floor(m / 60)).padStart(2, "0")}.${String(m % 60).padStart(2, "0")}`; };
export const interval = (x) => `${fmtTime(x.tid)}–${slut(x.tid, x.varighed)}`;
/** Bookingen ligger der stadig, men dagen er lukket eller spærret siden. Den aflyses aldrig af sig selv */
export const advarsel = (x) => (x.spaerret ? "Tiden er spærret. Flyt eller aflys bookingen" : x.lukket ? "Butikken har lukket på det tidspunkt. Flyt eller aflys bookingen" : "");

/** Kalender og ledige tider, præcis som kunden ser dem på hjemmesiden */
function VaelgTid({ id, value, onChange, fejl }) {
  const [d, setD] = useState(null);
  const [galt, setGalt] = useState("");
  const hent = useCallback(() => { setGalt(""); hentLedige({ data: { id } }).then((r) => setD(data(r)), () => setGalt("De ledige tider kunne ikke hentes.")).catch((e) => setGalt(e.message)); }, [id]);
  useEffect(hent, [hent, fejl]);
  if (galt) return <p className="a-besked a-besked--fejl" role="alert">{galt} <button type="button" className="a-link" onClick={hent}>Prøv igen</button></p>;
  if (!d) return <p className="a-graa" role="status">Henter ledige tider …</p>;
  const tider = d.dage[value.dato] ?? [];
  return (
    <div className="a-tid">
      <p className="sr-only" id="a-kal">Vælg en dato</p>
      <MonthCalendar allowed={new Set(Object.keys(d.dage))} value={value.dato} onChange={(x) => onChange({ dato: x, tid: "" })} labelledBy="a-kal" />
      {value.dato && (
        <fieldset><legend>{fmtDate(value.dato)}</legend>
          <div className="slots" role="group" aria-label="Ledige tider">{tider.map((t) => <button key={t} type="button" className={`slot${value.tid === t ? " is-on" : ""}`} aria-pressed={value.tid === t} onClick={() => onChange({ ...value, tid: t })}>{fmtKl(t)}</button>)}</div>
        </fieldset>
      )}
    </div>
  );
}

export function BookingVindue({ id, mig, medarbejdere, onLuk, onAendret }) {
  const [x, setX] = useState(null);
  const [galt, setGalt] = useState("");
  const [del, setDel] = useState(""); // "flyt", "aflys" eller "slet"
  const [ny, setNy] = useState({ dato: "", tid: "" });
  const [f, setF] = useState(null);
  const h = useHandling();
  const hent = useCallback(async () => {
    setGalt("");
    try { const d = data(await hentBooking({ data: { id } })); if (d) { setX(d); setF({ ansvarlig: d.ansvarlig || "", note: d.note || "" }); } } catch (e) { setGalt(e.message || "Bookingen kunne ikke hentes."); }
  }, [id]);
  useEffect(() => { hent(); }, [hent]);
  if (!x) return <Vindue titel="Booking" onLuk={onLuk}>{galt ? <Besked status={{ fejl: galt }} /> : <p role="status">Henter bookingen …</p>}<button type="button" className="a-knap a-knap--let" onClick={onLuk}>Luk</button></Vindue>;
  const maa = kan(mig, x.omraade, "rediger"), aktiv = x.status === "Ny" || x.status === "Bekræftet";
  const usendt = maa && (f.note !== (x.note || "") || f.ansvarlig !== (x.ansvarlig || ""));
  const efter = async (r) => { setDel(""); await hent(); onAendret(); if (r?.mail) h.setStatus({ ok: "" }); };
  const koer = async (fn, ok) => { const r = await h.koer(fn, { efter }); if (r?.ok) h.setStatus({ ok: ok + (MAIL[r.mail] ?? "") }); };
  const status = (s, ok) => () => koer(() => saetStatus({ data: { id, version: x.version, status: s } }), ok);
  const Knap = ({ s, ok, let: l, children }) => <button type="button" className={`a-knap${l ? " a-knap--let" : ""}`} disabled={h.venter} onClick={status(s, ok)}>{children}</button>;
  const faar = x.email ? (x.mailOpsat ? "Kunden får en mail om det." : "E-mail er ikke sat op, så kunden får ikke besked af sig selv.") : "Kunden har ikke oplyst en e-mail, så ring til kunden.";
  return (
    <Vindue titel={x.navn} onLuk={onLuk}>
      <p className="a-bk__linje"><span className={`a-status a-status--${farve(x.status)}`}>{x.status}</span><b>{fmtDate(x.dato, false, { year: true })}, kl. {interval(x)}</b></p>
      {advarsel(x) && <p className="a-besked a-besked--afvig" role="alert">{advarsel(x)}.</p>}
      <Besked status={h.status?.ok === "" ? null : h.status} />
      {maa && !del && (
        <div className="a-knapper a-bk__handling">
          {x.status === "Ny" && !x.begyndt && <Knap s="Bekræftet" ok="Bookingen er bekræftet.">Bekræft</Knap>}
          {x.begyndt && x.status !== "Aflyst" && x.status !== "Gennemført" && <Knap s="Gennemført" ok="Bookingen er markeret som gennemført." let={x.status === "Udeblevet"}>Gennemført</Knap>}
          {x.begyndt && x.status !== "Aflyst" && x.status !== "Udeblevet" && <Knap s="Udeblevet" ok="Bookingen er markeret som udeblevet." let>Udeblevet</Knap>}
          {aktiv && <button type="button" className="a-knap a-knap--let" onClick={() => { h.setStatus(null); setNy({ dato: "", tid: "" }); setDel("flyt"); }}>Flyt</button>}
          {aktiv && <button type="button" className="a-knap a-knap--let a-knap--roed" onClick={() => { h.setStatus(null); setDel("aflys"); }}>Aflys</button>}
          {x.status === "Aflyst" && !x.begyndt && <Knap s="Bekræftet" ok="Bookingen er åbnet og bekræftet igen." let>Åbn og bekræft igen</Knap>}
          {h.venter && <span role="status" className="a-graa">Gemmer …</span>}
        </div>
      )}
      {del === "aflys" && <div className="a-advarsel" role="alert"><p>Vil du aflyse bookingen? Tiden bliver ledig for andre. {faar}</p><div className="a-knapper"><GemKnap type="button" className="a-knap a-knap--fare" venter={h.venter} onClick={status("Aflyst", "Bookingen er aflyst.")}>Aflys bookingen</GemKnap><button type="button" className="a-knap a-knap--let" onClick={() => setDel("")}>Behold</button></div></div>}
      {del === "flyt" && (
        <form className="a-advarsel a-advarsel--ro" onSubmit={(e) => { e.preventDefault(); koer(() => flytBooking({ data: { id, version: x.version, dato: ny.dato, tid: ny.tid } }), "Bookingen er flyttet."); }}>
          <h3>Vælg en ny tid</h3>
          <VaelgTid id={id} value={ny} onChange={setNy} fejl={h.status?.fejl} />
          <p className="a-graa">{faar}</p>
          <div className="a-knapper"><GemKnap venter={h.venter} disabled={h.venter || !ny.tid} tekst="Flytter …">{ny.tid ? `Flyt til ${fmtDate(ny.dato, false, { cap: false })} ${fmtKl(ny.tid)}` : "Flyt"}</GemKnap><button type="button" className="a-knap a-knap--let" onClick={() => setDel("")}>Fortryd</button></div>
        </form>
      )}
      <dl className="a-data">
        <dt>Telefon</dt><dd>{x.telefon ? <a href={`tel:${x.telefon.replace(/[^\d+]/g, "")}`}>{x.telefon}</a> : "Ikke oplyst"}</dd>
        <dt>E-mail</dt><dd>{x.email ? <a href={`mailto:${x.email}`}>{x.email}</a> : "Ikke oplyst"}</dd>
        <dt>Formål</dt><dd>{x.formaal || "Ikke oplyst"}</dd>
        {x.maerke && <><dt>Mærke</dt><dd>{x.maerke}</dd></>}
        {x.produkt && <><dt>Produkt</dt><dd>{x.produkt}</dd></>}
        {x.besked && <><dt>Kundens besked</dt><dd className="a-tekst">{x.besked}</dd></>}
        <dt>Kilde</dt><dd>{x.kilde === "Personale" ? `Oprettet af ${x.oprettet_af || "personalet"}` : `${x.kilde}, booket på hjemmesiden`}. {tid(x.oprettet)}{x.engelsk ? ". Kunden skriver engelsk" : ""}</dd>
        {x.kort && <><dt>Kundens besøgskort</dt><dd><a href={x.engelsk ? `/en/visit-card/${x.kort}` : `/besoeg/${x.kort}`} target="_blank" rel="noreferrer">Åbn besøgskortet<span className="sr-only"> (åbner i en ny fane)</span></a></dd></>}
      </dl>
      <form onSubmit={(e) => { e.preventDefault(); koer(() => gemBooking({ data: { id, version: x.version, ansvarlig: f.ansvarlig || null, note: f.note } }), "Ændringerne er gemt."); }}>
        <Felt som="select" label="Ansvarlig medarbejder" value={f.ansvarlig} disabled={!maa} onChange={(e) => setF({ ...f, ansvarlig: e.target.value })}>
          <option value="">Ingen valgt</option>{medarbejdere.filter((m) => (erService(x.formaal) ? m.service : m.salg) || m.id === x.ansvarlig).map((m) => <option key={m.id} value={m.id}>{m.navn}</option>)}
        </Felt>
        <Felt som="textarea" label="Intern note" hjaelp="Kun personalet kan se noten. Den sendes aldrig til kunden." rows={3} maxLength={4000} value={f.note} disabled={!maa} onChange={(e) => setF({ ...f, note: e.target.value })} />
        <div className="a-knapper">
          {maa && <GemKnap venter={h.venter} disabled={h.venter || !usendt}>Gem</GemKnap>}
          <button type="button" className="a-knap a-knap--let" onClick={onLuk}>Luk</button>
          {kan(mig, x.omraade, "slet") && del !== "slet" && <button type="button" className="a-link a-link--fare" onClick={() => setDel("slet")}>Slet</button>}
        </div>
        {del === "slet" && <SletForAltid id={id} h={h} efter={() => { onAendret(); onLuk(); }} onFortryd={() => setDel("")} />}
      </form>
      <MailLog mails={x.mails} />
      <Historik liste={x.historik} />
    </Vindue>
  );
}
const naar = (o) => `${fmtDate(o.dato, false, { cap: false })} kl. ${fmtTime(o.tid)}`;
export const HIST = {
  oprettet: (r) => `Booket til ${naar(r.efter)}`,
  status: (r) => `Status ændret fra ${r.foer.status} til ${r.efter.status}`,
  flyttet: (r) => `Flyttet fra ${naar(r.foer)} til ${naar(r.efter)}`,
  ansvarlig: (r) => `Ansvarlig ændret fra ${r.foer.ansvarlig || "ingen"} til ${r.efter.ansvarlig || "ingen"}`,
  booking: () => "Lavet om til en booking",
  note: () => "Intern note ændret",
};

const TOM = { purpose: "", brand: "", subject: "", name: "", phone: "", email: "", message: "", note: "", ansvarlig: "", lang: "da" };
/** Booking fra et telefonopkald eller en kunde i butikken. Den er bekræftet med det samme */
export function NyBooking({ mig, medarbejdere, dato, mailOpsat, fra, onLuk, onOprettet }) {
  const [f, setF] = useState({ ...TOM, ...fra });
  const [t, setT] = useState({ dato: dato || "", tid: "" });
  const h = useHandling();
  const felt = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const maa = (p) => kan(mig, erService(p) ? "bookinger_service" : "bookinger_salg", "opret");
  const rolex = ROLEX.includes(f.purpose);
  const opret = () => h.koer(() => (t.tid ? opretBooking({ data: { ...f, brand: rolex ? "Rolex" : f.brand, rolex, date: t.dato, time: t.tid } }) : { ok: false, fejl: "Vælg en dato og et tidspunkt." }), { efter: (r) => onOprettet(r.data, `Bookingen er oprettet og bekræftet.${MAIL[r.mail] ?? ""}`) });
  return (
    <Vindue titel={fra ? "Lav henvendelsen om til en booking" : "Ny booking"} onLuk={onLuk}>
      <form noValidate onSubmit={(e) => { e.preventDefault(); opret(); }}>
        <Felt som="select" label="Formål" required {...felt("purpose")}><option value="">Vælg</option>
          <optgroup label="Butik">{FORMAAL.filter((x) => maa(x.da)).map((x) => <option key={x.key}>{x.da}</option>)}</optgroup>
          <optgroup label="Rolex">{ROLEX.filter(maa).map((x) => <option key={x}>{x}</option>)}</optgroup>
        </Felt>
        <VaelgTid value={t} onChange={setT} fejl={h.status?.fejl} />
        <div className="a-to">
          <Felt label="Kundens navn" required maxLength={200} autoComplete="off" {...felt("name")} />
          <Felt label="Telefon" type="tel" maxLength={40} autoComplete="off" {...felt("phone")} />
          <Felt label="E-mail" type="email" maxLength={200} autoComplete="off" autoCapitalize="none" hjaelp={mailOpsat ? "Kunden får en bekræftelse på mail." : "E-mail er ikke sat op endnu, så der sendes ingen bekræftelse."} {...felt("email")} />
          <Felt som="select" label="Kundens sprog" {...felt("lang")}><option value="da">Dansk</option><option value="en">Engelsk</option></Felt>
          {!rolex && <Felt label="Mærke (valgfrit)" maxLength={100} autoComplete="off" {...felt("brand")} />}
          <Felt label="Produkt (valgfrit)" maxLength={200} autoComplete="off" {...felt("subject")} />
        </div>
        <Felt som="textarea" label="Hvad ønsker kunden? (valgfrit)" rows={2} maxLength={4000} {...felt("message")} />
        <Felt som="textarea" label="Intern note (valgfrit)" hjaelp="Kun personalet kan se noten. Den sendes aldrig til kunden." rows={2} maxLength={4000} {...felt("note")} />
        <Felt som="select" label="Ansvarlig medarbejder" {...felt("ansvarlig")}><option value="">Ingen valgt</option>{medarbejdere.filter((m) => (erService(f.purpose) ? m.service : m.salg)).map((m) => <option key={m.id} value={m.id}>{m.navn}</option>)}</Felt>
        <Besked status={h.status} />
        <div className="a-knapper"><GemKnap venter={h.venter} tekst="Opretter …">Opret booking</GemKnap><button type="button" className="a-knap a-knap--let" onClick={onLuk}>Fortryd</button></div>
      </form>
    </Vindue>
  );
}
/** Vises, indtil e-mail er sat op, så ingen tror, at kunden får besked */
export const MailAdvarsel = ({ d, maaRette, hvad = "bookinger" }) => (!d.mailOpsat ? <p className="a-besked a-besked--afvig"><b>E-mail er ikke sat op.</b> Hverken kunder eller butik får mails om {hvad}.{hvad === "bookinger" ? " Giv selv kunden besked, når du bekræfter, flytter eller aflyser." : " Hold selv øje med nye henvendelser her."}</p>
  : !d.harButikMail ? <p className="a-besked a-besked--afvig">Butikken får ikke mail om nye {hvad}, fordi der ikke er valgt en adresse.{maaRette && <> <Link to="/admin/moedetider">Vælg den under Mødetider</Link>.</>}</p> : null);
