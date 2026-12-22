import { useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { adminKald, eksporter } from "@/lib/admin-fns";
import { dag, idag, tid } from "./navne";
import { glemMig, kan } from "./session";
import { Besked, Felt, GemKnap, Ingen, Vindue, useHandling } from "./ui";

const STATUS = { Booking: ["Ny", "Bekræftet", "Aflyst", "Afsluttet"], Besked: ["Ny", "I gang", "Afsluttet"] };
const omraade = (x) => `${x.mode === "Booking" ? "bookinger" : "henvendelser"}_${/(service|reparation|repair)/i.test(x.purpose || "") ? "service" : "salg"}`;
const kl = (t) => (t ? `kl. ${t.replace(":", ".")}` : "");

/** Bookinger og henvendelser. Databasen sender kun de rækker, rollen må se */
const PERIODE = { idag: "Bookinger i dag", uge: "Bookinger de næste 7 dage" };
export default function Indbakke({ type, mig, raekker, periode, aabn }) {
  const booking = type === "Booking";
  const [filter, setFilter] = useState(periode ? "Alle" : "Ny");
  const [valgt, setValgt] = useState(() => raekker.find((x) => x.id === aabn) ?? null);
  const eks = useHandling();
  if (!(booking ? mig.maaSeBookinger : mig.maaSeHenvendelser)) return <Ingen />;
  const o = booking ? "bookinger" : "henvendelser";
  const maaEks = kan(mig, `${o}_salg`, "eksporter") || kan(mig, `${o}_service`, "eksporter");
  const vis = raekker.filter((x) => filter === "Alle" || x.status === filter);
  const hent = () => eks.koer(() => eksporter({ data: { type } }), {
    ok: "Filen er hentet. Slet den igen, når du ikke skal bruge den.",
    efter: (r) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([r.csv], { type: "text/csv;charset=utf-8" })); a.download = `${o}-${idag()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); },
  });
  return (
    <>
      <div className="a-top"><h1>{PERIODE[periode] ?? (booking ? "Bookinger" : "Henvendelser")}</h1>{periode ? <Link to="/admin/bookinger" className="a-knap a-knap--let">Se alle bookinger</Link> : maaEks && <GemKnap type="button" className="a-knap a-knap--let" venter={eks.venter} tekst="Henter …" onClick={hent}>Eksportér til Excel</GemKnap>}</div>
      <Besked status={eks.status} />
      <div className="a-filtre" role="group" aria-label="Vis status">{[...STATUS[type].filter((s) => !periode || s !== "Aflyst"), "Alle"].map((s) => <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)}>{s} <span>{s === "Alle" ? raekker.length : raekker.filter((x) => x.status === s).length}</span></button>)}</div>
      {vis.length === 0 ? <p className="a-kort a-tom">{filter === "Ny" && !periode ? "Du er helt ajour." : "Der er ingen at vise."}</p> : (
        <ul className="a-raekker">{vis.map((x) => (
          <li key={x.id}><button type="button" onClick={() => setValgt(x)}>
            <span><b>{x.name}</b><small>{[x.purpose || x.subject, x.brand].filter(Boolean).join(" · ") || "Uden emne"}</small></span>
            <span>{booking ? <>{dag(x.date, true)}<small>{kl(x.time)}</small></> : <>{tid(x.created_at)}</>}</span>
            <span className={`a-status a-status--${x.status === "Ny" ? "ny" : x.status === "Bekræftet" ? "ok" : "x"}`}>{x.status}</span>
          </button></li>
        ))}</ul>
      )}
      {valgt && <Detalje x={valgt} mig={mig} onLuk={() => setValgt(null)} />}
    </>
  );
}

function Detalje({ x, mig, onLuk }) {
  const router = useRouter();
  const booking = x.mode === "Booking";
  const [f, setF] = useState({ status: x.status, date: x.date || "", time: (x.time || "").replace(".", ":"), note: x.note || "" });
  const [slet, setSlet] = useState(false);
  const h = useHandling();
  const o = omraade(x);
  const maa = kan(mig, o, "rediger");
  const ret = (k) => ({ value: f[k], disabled: !maa, onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const faerdig = async () => { glemMig(); await router.invalidate(); onLuk(); };
  const gem = () => h.koer(() => adminKald({ data: { fn: "adm_henvendelse_opdater", args: { p_id: x.id, p_status: f.status, p_date: booking ? f.date || null : null, p_time: booking ? f.time || null : null, p_note: f.note } } }), { ok: "Ændringerne er gemt.", efter: faerdig });
  return (
    <Vindue titel={x.name} onLuk={onLuk}>
      <dl className="a-data">
        <dt>Telefon</dt><dd>{x.phone ? <a href={`tel:${x.phone.replace(/[^\d+]/g, "")}`}>{x.phone}</a> : "Ikke oplyst"}</dd>
        <dt>E-mail</dt><dd><a href={`mailto:${x.email}`}>{x.email}</a></dd>
        {x.purpose && <><dt>Formål</dt><dd>{x.purpose}</dd></>}
        {(x.brand || x.subject) && <><dt>Om</dt><dd>{[x.subject, x.brand].filter(Boolean).join(" · ")}</dd></>}
        {booking && <><dt>Ønsket tid</dt><dd>{dag(x.date)} {kl(x.time)}</dd></>}
        <dt>Modtaget</dt><dd>{tid(x.created_at)}</dd>
        {x.message && <><dt>Besked</dt><dd className="a-tekst">{x.message}</dd></>}
      </dl>
      <form onSubmit={(e) => { e.preventDefault(); gem(); }}>
        <Felt som="select" label="Status" {...ret("status")}>{[...new Set([...STATUS[x.mode === "Booking" ? "Booking" : "Besked"], x.status])].map((s) => <option key={s}>{s}</option>)}</Felt>
        {booking && <div className="a-to"><Felt label="Dato" type="date" {...ret("date")} /><Felt label="Klokkeslæt" type="time" step={900} {...ret("time")} /></div>}
        <Felt som="textarea" label="Intern note" hjaelp="Kun personalet kan se noten." rows={3} maxLength={4000} {...ret("note")} />
        {maa && booking && (f.status !== x.status || f.date !== (x.date || "")) && <p className="a-graa">Kunden får ikke automatisk en mail om ændringen. Ring eller skriv til kunden.</p>}
        <Besked status={h.status} />
        <div className="a-knapper">
          {maa && <GemKnap venter={h.venter}>Gem</GemKnap>}
          <button type="button" className="a-knap a-knap--let" onClick={onLuk}>Luk</button>
          {kan(mig, o, "slet") && !slet && <button type="button" className="a-link a-link--fare" onClick={() => setSlet(true)}>Slet</button>}
        </div>
        {slet && <div className="a-advarsel" role="alert"><p>Oplysningerne slettes for altid og kan ikke hentes tilbage.</p><div className="a-knapper"><button type="button" className="a-knap a-knap--fare" disabled={h.venter} onClick={() => h.koer(() => adminKald({ data: { fn: "adm_henvendelse_slet", args: { p_id: x.id } } }), { ok: "Slettet.", efter: faerdig })}>Slet for altid</button><button type="button" className="a-knap a-knap--let" onClick={() => setSlet(false)}>Behold</button></div></div>}
      </form>
    </Vindue>
  );
}
