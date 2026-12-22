import { useEffect, useState } from "react";
import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import Forhaandsvisning, { visUgemt } from "@/admin/Forhaandsvisning";
import { antal, fmtDate, idag } from "@/admin/navne";
import { kan } from "@/admin/session";
import { TidInput } from "@/admin/felter";
import { Besked, Felt, GemKnap, Ingen, Vindue, data, side, useHandling } from "@/admin/ui";
import { WEEKLY, addDays, dkNow, fmtTime, grundDag, saetTider } from "@/data/hours";
import { fjernDag, gemDage, gemUge, hentTider } from "@/lib/indhold-fns";

export const Route = createFileRoute("/admin/_ind/aabningstider")({
  loader: async ({ context }) => (kan(context.mig, "aabningstider") ? data(await hentTider()) : null),
  staleTime: 0,
  ...side,
  component: Aabningstider,
});
const DAGE = ["Søndag", "Mandag", "Tirsdag", "Onsdag", "Torsdag", "Fredag", "Lørdag"];
const RAEKKE = [1, 2, 3, 4, 5, 6, 0];
const tider = (h) => (h ? `${fmtTime(h.a)}–${fmtTime(h.l)}` : "Lukket");
const tilTid = (h) => (h ? { a: h.opens, l: h.closes } : null);
const plusDag = (iso, n) => { const x = addDays(...iso.split("-").map(Number), n); return [x.y, x.m, x.d].map((v) => String(v).padStart(2, "0")).join("-"); };

/** Alle dage det næste år, der afviger fra de faste tider: helligdage, 31. december og dem, personalet har sat */
function dageFrem(datoer) {
  const n = dkNow(), ud = [];
  for (let i = 0; i <= 730; i++) {
    const x = addDays(n.y, n.m, n.d, i), g = grundDag(x.y, x.m, x.d), s = datoer[g.date];
    if (s) ud.push({ dato: g.date, da: s.da || "Særlig åbningstid", en: s.en || "", tid: s.a && s.l ? { a: s.a, l: s.l } : null, sat: true, beregnet: !!g.special });
    else if (g.special && i <= 365) ud.push({ dato: g.date, da: g.special.da, en: g.special.en, tid: tilTid(g.hours), spoerg: !!g.ask, beregnet: true });
  }
  return ud;
}

const besked = (ok, b) => (b.length ? `${ok} Bookingerne ligger der stadig, så flyt eller aflys dem selv.` : ok);
/** Gemmer. Rammer ændringen bookinger, vises de først, og intet gemmes, før brugeren vælger at fortsætte */
function useTider() {
  const router = useRouter();
  const h = useHandling();
  const [ramt, setRamt] = useState(null); // { bookinger, igen }
  const gem = (fn, args, { ok, efter } = {}, alligevel = false) => h.koer(() => fn({ data: { ...args, alligevel } }), {
    efter: async (r) => {
      if (!r.data.gemt) { setRamt({ bookinger: r.data.bookinger, igen: () => gem(fn, args, { ok, efter }, true) }); return; }
      setRamt(null); efter?.(besked(ok, r.data.bookinger)); await router.invalidate({ sync: true });
    },
  }).then((r) => { if (r?.data?.gemt) h.setStatus({ ok: besked(ok, r.data.bookinger) }); return r; });
  return { ...h, gem, ramt, luk: () => setRamt(null) };
}
function Ramt({ h }) {
  if (!h.ramt) return null;
  const { bookinger: b, igen } = h.ramt;
  return (
    <div className="a-advarsel" role="alert">
      <p><b>{b.length === 1 ? "1 booking ligger uden for den nye åbningstid." : `${b.length} bookinger ligger uden for den nye åbningstid.`}</b> {b.length === 1 ? "Den bliver ikke aflyst" : "De bliver ikke aflyst"}, så du skal selv flytte eller aflyse. Intet er gemt endnu.</p>
      <ul className="a-punkter">{b.map((x, i) => <li key={i}>{fmtDate(x.dato)} kl. {fmtTime(x.tid)}{x.id ? <>, <Link to="/admin/bookinger" search={{ vis: "liste", periode: "alle", id: x.id }} target="_blank">{x.navn}<span className="sr-only"> (åbner i en ny fane)</span></Link></> : ". Du har ikke adgang til at se kunden"}</li>)}</ul>
      <div className="a-knapper"><button type="button" className="a-knap a-knap--fare" disabled={h.venter} onClick={igen}>Gem alligevel</button><button type="button" className="a-knap a-knap--let" onClick={h.luk}>Fortryd</button></div>
    </div>
  );
}

function Aabningstider() {
  const { mig } = Route.useRouteContext();
  const d = Route.useLoaderData();
  const [vis, setVis] = useState(false);
  if (!d) return <Ingen />;
  saetTider(d); // de faste tider bruges, når dagene regnes ud
  const forhaandsvis = (t) => { visUgemt({ tider: t }); setVis(true); };
  return (
    <>
      <div className="a-top"><h1>Åbningstider</h1>{kan(mig, "topbesked", "opret") && <Link to="/admin/indhold" search={{ type: "besked" }} className="a-knap a-knap--let">Skriv en besked øverst på siden</Link>}</div>
      <p>Tiderne vises øverst og nederst på siden, på forsiden, kontaktsiden og Rolex-kontaktsiden, og de styrer, hvilke dage kunderne kan booke. En ændring slår igennem med det samme.</p>
      {!d.maaUge && <p className="a-besked">{d.maaDage ? "Du kan ændre særlige dage. De faste åbningstider kan du kun se." : "Din rolle kan se åbningstiderne, men ikke ændre dem."}</p>}
      <Uge d={d} onVis={forhaandsvis} />
      <Dage d={d} onVis={forhaandsvis} />
      {vis && <Forhaandsvisning titel="åbningstiderne" onLuk={() => setVis(false)} />}
    </>
  );
}

function Uge({ d, onVis }) {
  const start = WEEKLY.map(tilTid);
  const form = () => start.map((x) => ({ aaben: !!x, a: x?.a ?? "10:00", l: x?.l ?? "17:30" }));
  const [uge, setUge] = useState(form);
  const noegle = JSON.stringify(d.uge);
  useEffect(() => setUge(form()), [noegle]); // eslint-disable-line react-hooks/exhaustive-deps
  const h = useTider();
  const ny = uge.map((x) => (x.aaben ? { a: x.a, l: x.l } : null));
  const aendret = JSON.stringify(ny) !== JSON.stringify(start);
  const saet = (i, x) => { h.luk(); h.setStatus(null); setUge(uge.map((y, j) => (j === i ? { ...y, ...x } : y))); };
  if (!d.maaUge) return <section className="a-kort"><h2>Faste åbningstider</h2><ul className="a-liste">{RAEKKE.map((i) => <li key={i}><b>{DAGE[i]}</b><span>{tider(start[i])}</span></li>)}</ul></section>;
  return (
    <form className="a-kort" noValidate onSubmit={(e) => { e.preventDefault(); h.gem(gemUge, { uge: ny, version: d.version }, { ok: "De faste åbningstider er gemt." }); }}>
      <h2>Faste åbningstider</h2>
      <ul className="a-ugetider">{RAEKKE.map((i) => (
        <li key={i}>
          <label className="a-flueben"><input type="checkbox" checked={uge[i].aaben} onChange={(e) => saet(i, { aaben: e.target.checked })} /> {DAGE[i]}</label>
          {uge[i].aaben ? <span className="a-fratil"><TidInput aria-label={`${DAGE[i]} åbner`} value={uge[i].a} onChange={(e) => saet(i, { a: e.target.value })} /><span aria-hidden="true">til</span><TidInput aria-label={`${DAGE[i]} lukker`} value={uge[i].l} onChange={(e) => saet(i, { l: e.target.value })} /></span> : <span className="a-graa">Lukket</span>}
        </li>
      ))}</ul>
      <Ramt h={h} />
      <Besked status={h.status} />
      {!h.ramt && <div className="a-knapper"><GemKnap venter={h.venter} disabled={h.venter || !aendret}>Gem åbningstiderne</GemKnap><button type="button" className="a-knap a-knap--let" onClick={() => onVis({ uge: ny, datoer: d.datoer })}>Forhåndsvis</button></div>}
    </form>
  );
}

const TOM = { fra: "", til: "", lukket: true, a: "10:00", l: "15:00", da: "", en: "" };
function Dage({ d, onVis }) {
  const [ret, setRet] = useState(null); // { ...TOM, enkelt }
  const h = useTider();
  const liste = dageFrem(d.datoer);
  const mangler = liste.filter((x) => !x.sat && !x.spoerg);
  const bekraeft = (l) => h.gem(gemDage, { dage: l.map((x) => ({ dato: x.dato, a: x.tid?.a ?? null, l: x.tid?.l ?? null, da: x.da, en: x.en })), version: d.version }, { ok: l.length === 1 ? `${fmtDate(l[0].dato)} er bekræftet.` : `${l.length} dage er bekræftet.` });
  const aabn = (x) => setRet({ fra: x.dato, til: x.dato, lukket: !x.tid && !x.spoerg, a: x.tid?.a ?? "10:00", l: x.tid?.l ?? "15:00", da: x.da, en: x.en, enkelt: x.da });
  return (
    <section className="a-kort">
      <div className="a-top"><h2>Lukkedage og særlige åbningstider</h2>{d.maaDage && <button type="button" className="a-knap" onClick={() => setRet(TOM)}>Tilføj dag eller periode</button>}</div>
      <p>Helligdagene er regnet ud for det næste år og er lukkedage, indtil I siger andet. Hjemmesiden nævner en særlig dag 45 dage før.</p>
      {d.maaDage && mangler.length > 1 && <p><button type="button" className="a-knap a-knap--let" disabled={h.venter} onClick={() => bekraeft(mangler)}>{`Bekræft ${antal(mangler.length, "helligdag", "helligdage")} som lukket`}</button></p>}
      <Ramt h={h} />
      <Besked status={h.status} />
      <ul className="a-liste a-dagliste">{liste.map((x) => (
        <li key={x.dato}>
          <span className="a-bryd"><b>{fmtDate(x.dato, false, { year: true })}</b><small>{x.da}{!x.en && ". Mangler engelsk navn"}</small></span>
          <span className="a-dagliste__tid">{x.spoerg ? "Ikke bekræftet" : tider(x.tid)}<small className={`a-status a-status--${x.sat ? "ok" : x.spoerg ? "fejl" : "ny"}`}>{x.sat ? "Bekræftet" : x.spoerg ? "Vises som \"Kontakt butikken\"" : "Beregnet"}</small></span>
          {d.maaDage && <span className="a-dagliste__valg">
            {!x.sat && !x.spoerg && <button type="button" className="a-link" disabled={h.venter} aria-label={`Bekræft ${fmtDate(x.dato, false, { cap: false })}`} onClick={() => bekraeft([x])}>Bekræft</button>}
            <button type="button" className="a-link" disabled={h.venter} aria-label={`Ret ${fmtDate(x.dato, false, { cap: false })}`} onClick={() => aabn(x)}>Ret</button>
            {x.sat && <button type="button" className="a-link" disabled={h.venter} aria-label={`Fjern ${fmtDate(x.dato, false, { cap: false })}`} onClick={() => h.gem(fjernDag, { dato: x.dato, version: d.version }, { ok: x.beregnet ? "Dagen følger igen helligdagen." : "Dagen følger igen de faste åbningstider." })}>Fjern</button>}
          </span>}
        </li>
      ))}</ul>
      {ret && <DagVindue start={ret} d={d} onVis={onVis} onLuk={() => setRet(null)} onGemt={(ok) => { setRet(null); h.setStatus({ ok }); }} />}
    </section>
  );
}

function DagVindue({ start, d, onVis, onLuk, onGemt }) {
  const [f, setF] = useState(start);
  const h = useTider();
  const saet = (x) => { h.luk(); h.setStatus(null); setF({ ...f, ...x }); };
  const felt = (k) => ({ value: f[k], onChange: (e) => saet({ [k]: e.target.value }) });
  /** Dagene fra og med den første til og med den sidste. null, hvis datoerne ikke kan bruges */
  function dage() {
    const til = f.til || f.fra;
    if (!f.fra || til < f.fra) return null;
    const ud = [];
    for (let x = f.fra; x <= til && ud.length < 63; x = plusDag(x, 1)) ud.push({ dato: x, a: f.lukket ? null : f.a, l: f.lukket ? null : f.l, da: f.da.trim(), en: f.en.trim() });
    return ud;
  }
  const fejl = () => (!f.fra ? "Vælg en dato." : f.til && f.til < f.fra ? "Slutdatoen skal ligge efter startdatoen." : dage().length > 62 ? "Vælg højst 62 dage ad gangen." : !f.da.trim() ? "Skriv, hvad dagen hedder på hjemmesiden, fx Juleferie." : !f.lukket && !(f.a && f.l && f.l > f.a) ? "Lukketid skal ligge efter åbningstid." : null);
  const gem = () => {
    const x = fejl();
    if (x) { h.setStatus({ fejl: x }); return; }
    const l = dage(), ok = l.length === 1 ? `${fmtDate(l[0].dato)} er gemt.` : `${l.length} dage er gemt.`;
    h.gem(gemDage, { dage: l, version: d.version }, { ok, efter: onGemt });
  };
  const vis = () => { const x = fejl(); if (x) { h.setStatus({ fejl: x }); return; } onVis({ uge: d.uge, datoer: { ...d.datoer, ...Object.fromEntries(dage().map(({ dato, ...r }) => [dato, r])) } }); };
  return (
    <Vindue titel={start.enkelt ? `Ret ${start.enkelt}` : "Tilføj dag eller periode"} onLuk={onLuk}>
      <form noValidate onSubmit={(e) => { e.preventDefault(); gem(); }}>
        <div className="a-to">
          <Felt label={start.enkelt ? "Dato" : "Fra og med"} type="date" min={idag()} readOnly={!!start.enkelt} {...felt("fra")} />
          {!start.enkelt && <Felt label="Til og med (valgfrit)" type="date" min={f.fra || idag()} hjaelp="Tomt felt: kun én dag." {...felt("til")} />}
        </div>
        <div className="a-filtre" role="group" aria-label="Åbent eller lukket"><button type="button" aria-pressed={f.lukket} onClick={() => saet({ lukket: true })}>Lukket</button><button type="button" aria-pressed={!f.lukket} onClick={() => saet({ lukket: false })}>Åbent</button></div>
        {!f.lukket && <div className="a-to"><Felt label="Åbner" type="time" step={300} {...felt("a")} /><Felt label="Lukker" type="time" step={300} {...felt("l")} /></div>}
        <Felt label="Navn på dansk" maxLength={60} hjaelp="Vises på hjemmesiden, fx Juleferie." {...felt("da")} />
        <Felt label="Navn på engelsk" maxLength={60} {...felt("en")} />
        {f.da.trim() && !f.en.trim() && <p className="a-besked a-besked--afvig">Det engelske navn mangler. De engelske sider viser det danske.</p>}
        <Ramt h={h} />
        <Besked status={h.status} />
        {!h.ramt && <div className="a-knapper"><GemKnap venter={h.venter}>Gem</GemKnap><button type="button" className="a-knap a-knap--let" onClick={vis}>Forhåndsvis</button><button type="button" className="a-knap a-knap--let" onClick={onLuk}>Fortryd</button></div>}
      </form>
    </Vindue>
  );
}
