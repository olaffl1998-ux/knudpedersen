import { useCallback, useEffect, useRef, useState } from "react";
import { Link, createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import LogoLoader from "@/components/LogoLoader";
import { DatoInput } from "@/admin/felter";
import { BookingVindue, MailAdvarsel, NyBooking, advarsel, farve, interval } from "@/admin/Booking";
import { hentNed } from "@/admin/csv";
import { antal, fmtDate, idag } from "@/admin/navne";
import { kan, opdaterMig } from "@/admin/session";
import { Besked, Felt, GemKnap, Ingen, data, side, useHandling } from "@/admin/ui";
import { addDays, dayInfo, fmtTime, isoDate } from "@/data/hours";
import { eksporter } from "@/lib/admin-fns";
import { hentBookinger } from "@/lib/booking-fns";

const STATUS = ["Ny", "Bekræftet", "Gennemført", "Aflyst", "Udeblevet"];
const PERIODER = { kommende: "Kommende", uge: "De næste 7 dage", tidligere: "Tidligere", alle: "Alle datoer" };
const tekst = (v) => (typeof v === "string" ? v.slice(0, 100) || undefined : undefined);
const kun = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
const DATO = /^\d{4}-\d{2}-\d{2}$/;
export const Route = createFileRoute("/admin/_ind/bookinger")({
  // Kun visning og filtre står i adressen. Søgeord og kundeoplysninger gør aldrig
  validateSearch: (s) => kun({ vis: ["dag", "uge", "liste"].includes(s.vis) ? s.vis : undefined, dato: DATO.test(s.dato || "") ? s.dato : undefined, periode: PERIODER[s.periode] ? s.periode : undefined, status: s.status === "alle" || STATUS.includes(s.status) ? s.status : undefined,
    formaal: tekst(s.formaal), maerke: tekst(s.maerke), ansvarlig: tekst(s.ansvarlig), kilde: ["Butik", "Rolex", "Personale"].includes(s.kilde) ? s.kilde : undefined, side: Number(s.side) > 1 ? Math.floor(Number(s.side)) : undefined, id: tekst(s.id) }),
  ...side,
  component: Bookinger,
});
const plus = (d, n) => { const x = addDays(...d.split("-").map(Number), n); return isoDate(x.y, x.m, x.d); };
const ugedag = (d) => (new Date(`${d}T12:00:00Z`).getUTCDay() + 6) % 7; // mandag = 0
const mandag = (d) => plus(d, -ugedag(d));
const FILTRE = ["status", "formaal", "maerke", "ansvarlig", "kilde"];

function Bookinger() {
  const { mig } = Route.useRouteContext();
  return mig.maaSeBookinger ? <Liste mig={mig} /> : <Ingen />;
}
function Liste({ mig }) {
  const s = Route.useSearch();
  const gaa = useNavigate({ from: "/admin/bookinger" }), router = useRouter();
  const [q, setQ] = useState("");
  const [soeg, setSoeg] = useState("");
  const [o, setO] = useState({ d: null, fejl: "", henter: true });
  const [ny, setNy] = useState(false);
  const [ok, setOk] = useState("");
  const nr = useRef(0);
  const ret = useCallback((x) => gaa({ search: (f) => kun({ ...f, side: undefined, ...x }), replace: true, resetScroll: false }), [gaa]);
  // Dag er standard på mobil, og uge er standard på skærme med plads
  useEffect(() => { if (!s.vis) ret({ vis: window.matchMedia("(min-width: 900px)").matches ? "uge" : "dag" }); }, [s.vis, ret]);
  useEffect(() => { const t = setTimeout(() => setSoeg(q.trim()), 300); return () => clearTimeout(t); }, [q]);
  const i = idag(), dato = s.dato || i, vis = soeg ? "liste" : s.vis, periode = soeg ? "alle" : s.periode || "kommende";
  const fra = vis === "dag" ? dato : vis === "uge" ? mandag(dato) : { kommende: i, uge: plus(i, 1) }[periode];
  const til = vis === "dag" ? dato : vis === "uge" ? plus(mandag(dato), 6) : { uge: plus(i, 7), tidligere: plus(i, -1) }[periode];
  const valg = JSON.stringify(kun({ fra, til, status: soeg && !s.status ? "alle" : s.status, formaal: s.formaal, maerke: s.maerke, ansvarlig: s.ansvarlig, kilde: s.kilde, q: soeg || undefined, side: vis === "liste" ? s.side : undefined, alt: vis === "liste" ? undefined : true, nyeste: periode === "tidligere" && vis === "liste" ? true : undefined }));
  const hent = useCallback(async () => {
    const n = ++nr.current;
    setO((x) => ({ ...x, fejl: "", henter: true }));
    try { const d = data(await hentBookinger({ data: JSON.parse(valg) })); if (n === nr.current && d) setO({ d, fejl: "", henter: false }); }
    catch (e) { if (n === nr.current) setO((x) => ({ ...x, fejl: /Noget gik|adgang/.test(e?.message || "") ? e.message : "Bookingerne kunne ikke hentes.", henter: false })); }
  }, [valg]);
  useEffect(() => { if (s.vis) hent(); }, [hent, s.vis]);
  // Nye bookinger vises, når man vender tilbage til fanen
  useEffect(() => { const f = () => { if (document.visibilityState === "visible") hent(); }; document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, [hent]);
  const aendret = () => { hent(); opdaterMig().then((ok) => ok && router.invalidate()); };
  const eks = useHandling();
  const d = o.d;
  const maaEks = kan(mig, "bookinger_salg", "eksporter") || kan(mig, "bookinger_service", "eksporter"), maaOprette = kan(mig, "bookinger_salg", "opret") || kan(mig, "bookinger_service", "opret");
  const brugte = FILTRE.filter((k) => s[k]).length;
  const Valg = (navn, k, alle, liste) => <Felt som="select" label={navn} value={s[k] || ""} onChange={(e) => ret({ [k]: e.target.value || undefined })}><option value="">{alle}</option>{liste.map((x) => (Array.isArray(x) ? <option key={x[0]} value={x[0]}>{x[1]}</option> : <option key={x}>{x}</option>))}</Felt>;
  const med = (k, l) => (s[k] && !l.includes(s[k]) ? [...l, s[k]] : l);
  const aabn = (id) => { setOk(""); ret({ id, side: s.side }); };
  return (
    <>
      <div className="a-top"><h1>Bookinger</h1>
        <div className="a-knapper">
          {d?.maaIndstille && <Link to="/admin/moedetider" className="a-knap a-knap--let">Mødetider</Link>}
          {maaEks && <GemKnap type="button" className="a-knap a-knap--let" venter={eks.venter} tekst="Henter …" onClick={() => eks.koer(() => eksporter({ data: { type: "Booking" } }), { ok: "Filen er hentet. Slet den igen, når du ikke skal bruge den.", efter: (r) => hentNed(`bookinger-${idag()}.csv`, r.csv) })}>Eksportér til Excel</GemKnap>}
          {maaOprette && d && <button type="button" className="a-knap" onClick={() => { setOk(""); setNy(true); }}>Ny booking</button>}
        </div>
      </div>
      <Besked status={eks.status || (ok ? { ok } : null)} />
      {d && <MailAdvarsel d={d} maaRette={d.maaIndstille} />}
      <form className="a-kort a-soeg" role="search" onSubmit={(e) => { e.preventDefault(); setSoeg(q.trim()); }}>
        <Felt label="Søg på navn, e-mail, telefon eller produkt" type="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
        <details><summary>Filtre{brugte > 0 && ` (${brugte} valgt)`}</summary>
          <div className="a-soeg__valg">
            {Valg("Status", "status", "Alle undtagen aflyste", [...STATUS, ["alle", "Alle"]])}
            {Valg("Formål", "formaal", "Alle", med("formaal", d?.formaal ?? []))}
            {Valg("Mærke", "maerke", "Alle", med("maerke", d?.maerker ?? []))}
            {Valg("Medarbejder", "ansvarlig", "Alle", [["ingen", "Ingen valgt"], ...(d?.medarbejdere ?? []).map((m) => [m.id, m.navn])])}
            {Valg("Kilde", "kilde", "Alle", ["Butik", "Rolex", ["Personale", "Oprettet af personalet"]])}
          </div>
          {brugte > 0 && <button type="button" className="a-link" onClick={() => ret(Object.fromEntries(FILTRE.map((k) => [k, undefined])))}>Nulstil filtre</button>}
        </details>
      </form>
      {!soeg && (
        <div className="a-bk__styr">
          <div className="a-filtre" role="group" aria-label="Visning">{[["dag", "Dag"], ["uge", "Uge"], ["liste", "Liste"]].map(([k, n]) => <button key={k} type="button" aria-pressed={vis === k} onClick={() => ret({ vis: k, periode: undefined })}>{n}</button>)}</div>
          {vis === "liste" ? <div className="a-filtre" role="group" aria-label="Periode">{Object.entries(PERIODER).map(([k, n]) => <button key={k} type="button" aria-pressed={periode === k} onClick={() => ret({ periode: k })}>{n}</button>)}</div> : (
            <div className="a-bk__naeste">
              <button type="button" className="a-knap a-knap--let" aria-label={vis === "uge" ? "Forrige uge" : "Forrige dag"} onClick={() => ret({ dato: plus(dato, vis === "uge" ? -7 : -1) })}>‹</button>
              <DatoInput behold aria-label={vis === "uge" ? "Vis ugen med datoen" : "Vis datoen"} value={dato} onChange={(e) => DATO.test(e.target.value) && ret({ dato: e.target.value })} />
              <button type="button" className="a-knap a-knap--let" aria-label={vis === "uge" ? "Næste uge" : "Næste dag"} onClick={() => ret({ dato: plus(dato, vis === "uge" ? 7 : 1) })}>›</button>
              {dato !== i && <button type="button" className="a-link" onClick={() => ret({ dato: undefined })}>I dag</button>}
            </div>
          )}
        </div>
      )}
      {o.fejl && <div className="a-kort a-overblik__fejl" role="alert"><p>{o.fejl} Prøv igen om et øjeblik.</p><button type="button" className="a-knap" onClick={hent}>Prøv igen</button></div>}
      {!d && !o.fejl && <div className="a-venter a-venter--lav"><LogoLoader size="m" text="Henter bookinger …" /></div>}
      {d && !o.fejl && <div aria-busy={o.henter || undefined}>{vis === "dag" ? <Dag d={d} dato={dato} aabn={aabn} /> : vis === "uge" ? <Uge d={d} fra={mandag(dato)} aabn={aabn} onDag={(x) => ret({ vis: "dag", dato: x })} /> : <Raekker d={d} aabn={aabn} s={s} ret={ret} titel={soeg ? "Søgning i alle bookinger" : PERIODER[periode]} />}</div>}
      {s.id && <BookingVindue key={s.id} id={s.id} mig={mig} medarbejdere={d?.medarbejdere ?? []} onLuk={() => ret({ id: undefined, side: s.side })} onAendret={aendret} />}
      {ny && <NyBooking mig={mig} medarbejdere={d.medarbejdere} mailOpsat={d.mailOpsat} dato={vis === "dag" ? dato : ""} onLuk={() => setNy(false)} onOprettet={(id, t) => { setNy(false); setOk(t); aendret(); }} />}
    </>
  );
}

const tider = (dato) => { const x = dayInfo(...dato.split("-").map(Number)); return x.ask ? "Åbningstiden er ikke bekræftet" : x.hours ? `Åbent ${fmtTime(x.hours.opens)}–${fmtTime(x.hours.closes)}` : `Lukket${x.special ? ` (${x.special.da})` : ""}`; };
const om = (x) => [x.formaal, x.produkt, x.maerke].filter(Boolean).join(" · ") || "Uden formål";
const kildenavn = (x) => (x.kilde === "Personale" ? "Oprettet af personalet" : x.kilde);

/** Dagens bookinger og spærringer i tidsorden */
function Dag({ d, dato, aabn }) {
  const poster = [...d.raekker.map((x) => ({ t: x.tid, x })), ...d.spaerringer.map((sp) => ({ t: sp.fra, sp }))].sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0));
  return (
    <section className="a-kort"><h2>{fmtDate(dato)}</h2><p className="a-graa">{tider(dato)}. {antal(d.antal, "booking", "bookinger")}.</p>
      {poster.length === 0 ? <p className="a-tom-dag">Der er ingen bookinger den dag.</p> : <ol className="a-dag">{poster.map(({ x, sp }) => (sp ? <Spaerret key={`s${sp.id}`} sp={sp} /> : (
        <li key={x.id}><button type="button" onClick={() => aabn(x.id)}>
          <time dateTime={x.tid}>{interval(x)}</time>
          <span><b>{x.navn}</b><small>{om(x)}</small><small>{kildenavn(x)}{x.ansvarlig ? ` · ${x.ansvarlig}` : ""}</small>{advarsel(x) && <em>{advarsel(x)}.</em>}</span>
          <span className={`a-status a-status--${farve(x.status)}`}>{x.status}</span>
        </button></li>
      )))}</ol>}
    </section>
  );
}
const Spaerret = ({ sp }) => <li className="a-dag__spaer"><time dateTime={sp.fra}>{sp.fra === "00:00" && sp.til === "24:00" ? "Hele dagen" : `${fmtTime(sp.fra)}–${fmtTime(sp.til)}`}</time><span>Spærret{sp.grund ? `: ${sp.grund}` : ""}</span></li>;

/** Søndag vises kun, når der er noget den dag */
function Uge({ d, fra, aabn, onDag }) {
  const dage = Array.from({ length: 7 }, (_, n) => plus(fra, n)).map((x) => ({ x, b: d.raekker.filter((r) => r.dato === x), sp: d.spaerringer.filter((r) => r.dato === x) })).filter((y, n) => n < 6 || y.b.length || y.sp.length);
  const i = idag();
  return (
    <section aria-label={`Uge fra ${fmtDate(fra)}`}><p className="a-graa" role="status">{antal(d.antal, "booking", "bookinger")} i ugen.</p>
      <div className="a-uge" style={{ "--dage": dage.length }}>{dage.map(({ x, b, sp }) => (
        <div key={x} className={`a-uge__dag${x === i ? " er-idag" : ""}`}>
          <h2><button type="button" className="a-link" onClick={() => onDag(x)}>{fmtDate(x)}</button></h2><p className="a-graa">{tider(x)}</p>
          <ol>{sp.map((y) => <Spaerret key={y.id} sp={y} />)}{b.map((r) => (
            <li key={r.id}><button type="button" className={`er-${farve(r.status)}`} onClick={() => aabn(r.id)}><time dateTime={r.tid}>{interval(r)}</time><b>{r.navn}</b><small>{r.formaal || "Uden formål"}</small><span className={`a-status a-status--${farve(r.status)}`}>{r.status}</span>{advarsel(r) && <em>{r.spaerret ? "Tiden er spærret" : "Butikken har lukket"}</em>}</button></li>
          ))}</ol>
        </div>
      ))}</div>
    </section>
  );
}

function Raekker({ d, aabn, s, ret, titel }) {
  const nr = s.side || 1, sider = Math.ceil(d.antal / 50);
  return (
    <>
      <p role="status" className="a-graa">{titel}: {antal(d.antal, "booking", "bookinger")}.</p>
      {d.raekker.length === 0 ? <p className="a-kort a-tom">{s.status === "Ny" ? "Du er helt ajour." : "Der er ingen bookinger at vise."}</p> : (
        <ul className="a-raekker">{d.raekker.map((x) => (
          <li key={x.id}><button type="button" onClick={() => aabn(x.id)}>
            <span><b>{x.navn}</b><small>{om(x)}</small><small>{kildenavn(x)}{x.ansvarlig ? ` · ${x.ansvarlig}` : ""}</small></span>
            <span>{fmtDate(x.dato, false, { year: true })}<small>kl. {interval(x)}</small>{advarsel(x) && <em className="a-afvig">{x.spaerret ? "Tiden er spærret" : "Butikken har lukket"}</em>}</span>
            <span className={`a-status a-status--${farve(x.status)}`}>{x.status}</span>
          </button></li>
        ))}</ul>
      )}
      {sider > 1 && <nav className="a-sider" aria-label="Sider"><button type="button" className="a-knap a-knap--let" disabled={nr <= 1} onClick={() => ret({ side: nr - 1 > 1 ? nr - 1 : undefined })}>Forrige</button><span>Side {nr} af {sider}</span><button type="button" className="a-knap a-knap--let" disabled={nr >= sider} onClick={() => ret({ side: nr + 1 })}>Næste</button></nav>}
    </>
  );
}
