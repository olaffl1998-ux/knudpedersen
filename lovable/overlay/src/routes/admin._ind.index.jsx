import { useCallback, useEffect, useRef, useState } from "react";
import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import LogoLoader, { LogoMark } from "@/components/LogoLoader";
import { glemMig, kan, opdaterMig } from "@/admin/session";
import { antal, dag, idag } from "@/admin/navne";
import { data, side } from "@/admin/ui";
import { adminKald, hentOverblik } from "@/lib/admin-fns";
import { dayInfo, dkNow, fmtDate, fmtTime, upcomingSpecial } from "@/data/hours";

export const Route = createFileRoute("/admin/_ind/")({ ...side, component: Forside });

/** Godmorgen til kl. 10, goddag til kl. 18 og derefter godaften, altid efter dansk tid */
const hilsen = () => { const t = dkNow().mins / 60; return t >= 5 && t < 10 ? "Godmorgen" : t >= 10 && t < 18 ? "Goddag" : "Godaften"; };

/** Henter tallene, når siden åbnes, og igen, når brugeren vender tilbage til fanen. Ellers aldrig af sig selv */
function useOverblik() {
  const router = useRouter();
  const [s, setS] = useState({ d: null, fejl: false, henter: true });
  const nr = useRef(0);
  const hent = useCallback(async () => {
    const n = ++nr.current;
    setS((x) => ({ ...x, fejl: false, henter: true }));
    try {
      const d = data(await hentOverblik());
      if (n === nr.current && d) setS({ d, fejl: false, henter: false });
    } catch {
      if (n === nr.current) setS((x) => ({ ...x, fejl: true, henter: false }));
    }
  }, []);
  useEffect(() => {
    hent();
    // Tallene i menuen og rettighederne følger med
    const tilbage = () => { if (document.visibilityState === "visible") { hent(); opdaterMig().then((ok) => ok && router.invalidate()); } };
    document.addEventListener("visibilitychange", tilbage);
    return () => { nr.current++; document.removeEventListener("visibilitychange", tilbage); };
  }, [hent, router]);
  return { ...s, hent };
}

function Forside() {
  const { mig } = Route.useRouteContext();
  const router = useRouter();
  const o = useOverblik();
  // Skjoldet tegnes kun ved dagens første besøg. Siden kan bruges imens
  const [foerste] = useState(mig.foersteBesoegIdag);
  useEffect(() => { if (foerste) adminKald({ data: { fn: "adm_set_velkommen" } }).then(glemMig).catch(() => null); }, [foerste]);
  return (
    <>
      <div className="a-velkommen">
        {foerste && <span className="kpl kpl--m" style={{ "--kpl-h": "56px" }}><LogoMark /></span>}
        <div>
          <h1 suppressHydrationWarning>{hilsen()}{mig.fornavn ? `, ${mig.fornavn}` : ""}<span className="a-velkommen__rolle"> · {mig.rollenavn}</span></h1>
          <div role="status">{o.d && <Nyt d={o.d} />}</div>
          <Aabent mig={mig} />
          {mig.slutdato && <p className="a-graa">Din adgang slutter {dag(mig.slutdato)}.</p>}
        </div>
      </div>
      {o.fejl && (
        <div className="a-kort a-overblik__fejl" role="alert"><p>{o.d ? "Tallene kunne ikke opdateres, så du ser de seneste, vi har." : "Vi kunne ikke hente dine tal lige nu."} Prøv igen om et øjeblik.</p><button type="button" className="a-knap" onClick={o.hent}>Prøv igen</button></div>
      )}
      {!o.d && o.henter && <div className="a-venter a-venter--lav">{foerste ? <p role="status">Henter dine tal …</p> : <LogoLoader size="m" text="Henter dine tal …" />}</div>}
      {o.d && <Tal d={o.d} />}
      {mig.beskeder.length > 0 && (
        <section className="a-kort" aria-labelledby="bsk"><h2 id="bsk">Beskeder om fuld adgang</h2>
          <ul className="a-liste">{mig.beskeder.map((b) => <li key={b.id}><span>{b.tekst}.</span><button type="button" className="a-link" onClick={async () => { await adminKald({ data: { fn: "adm_besked_laest", args: { p_id: b.id } } }); glemMig(); router.invalidate(); }}>Marker som læst</button></li>)}</ul>
        </section>
      )}
      <Genveje mig={mig} />
      {o.d && mig.fuld && <System d={o.d} mig={mig} />}
    </>
  );
}

function Nyt({ d }) {
  const nye = [d.bookinger?.nye > 0 && [antal(d.bookinger.nye, "ny booking", "nye bookinger"), "/admin/bookinger", { vis: "liste", periode: "alle", status: "Ny" }], d.henvendelser?.nye > 0 && [antal(d.henvendelser.nye, "ny henvendelse", "nye henvendelser"), "/admin/henvendelser", { status: "Ny" }]].filter(Boolean);
  if (nye.length) return <p>Du har {nye.map(([t, to, search], i) => <span key={to}>{i > 0 && " og "}<Link to={to} search={search}>{t}</Link></span>)}.</p>;
  // Roller uden bookinger og henvendelser er ajour, når ingen produkter mangler noget
  return d.bookinger || d.henvendelser || !d.produkter?.mangler ? <p>Du er helt ajour.</p> : null;
}

/** Dagens åbningstid og de særlige dage den næste uge. Er der ingen, nævnes den næste, der kommer */
function Aabent({ mig }) {
  const n = dkNow();
  const i = dayInfo(n.y, n.m, n.d);
  const kommer = upcomingSpecial(60).filter((x) => x.date !== i.date);
  const uge = kommer.filter((x) => (Date.parse(x.date) - Date.parse(i.date)) / 864e5 <= 7);
  const vis = uge.length ? uge : kommer.slice(0, 1);
  const lukket = vis.filter((x) => !x.hours && !x.ask).map((x) => fmtDate(x.date, false, { cap: false }).replace(/^\S+ /, ""));
  // "24. december, 25. december og 26. december" bliver til "24., 25. og 26. december"
  const datoer = lukket.map((d, j) => (lukket[j + 1]?.split(" ")[1] === d.split(" ")[1] ? d.split(" ")[0] : d));
  const dele = [
    `I dag: ${i.ask ? "åbningstiden er ikke bekræftet" : i.hours ? `åbent ${fmtTime(i.hours.opens)}–${fmtTime(i.hours.closes)}` : "lukket"}${i.special ? ` (${i.special.da})` : ""}`,
    ...vis.filter((x) => x.hours).map((x) => `${fmtDate(x.date)}: ${fmtTime(x.hours.opens)}–${fmtTime(x.hours.closes)} (${x.special.da})`),
    datoer.length > 0 && `Lukket ${datoer.length > 1 ? `${datoer.slice(0, -1).join(", ")} og ${datoer.at(-1)}` : datoer[0]}`,
    ...vis.filter((x) => x.ask).map((x) => `${fmtDate(x.date)}: åbningstiden er ikke bekræftet`),
  ].filter(Boolean);
  return <p className="a-aabent" suppressHydrationWarning>{dele.join(". ")}.{kan(mig, "aabningstider") && <> <Link to="/admin/aabningstider">Se åbningstider</Link></>}</p>;
}

function Tal({ d }) {
  const kort = [
    d.bookinger && [d.bookinger.idag, "Dagens bookinger", "/admin/bookinger", { vis: "dag" }],
    d.bookinger && [d.bookinger.uge, "Bookinger de næste 7 dage", "/admin/bookinger", { vis: "liste", periode: "uge" }],
    d.bookinger && [d.bookinger.nye, "Nye bookinger, der venter på bekræftelse", "/admin/bookinger", { vis: "liste", periode: "alle", status: "Ny" }, true],
    d.henvendelser && [d.henvendelser.nye, "Nye henvendelser", "/admin/henvendelser", { status: "Ny" }, true],
    d.henvendelser && [d.henvendelser.gamle, "Henvendelser uden svar i over 24 timer", "/admin/henvendelser", { status: "gamle" }, true],
    d.produkter && [d.produkter.mangler, `Produkter uden billede${d.produkter.medPris ? " eller pris" : ""}`, "/admin/produkter", { mangler: "noget" }, true],
    d.produkter && [d.produkter.gennemgang, "Produkter, der ikke er gennemgået i 90 dage", "/admin/produkter", { mangler: "gennemgang" }],
  ].filter(Boolean);
  return (
    <div className={`a-overblik${d.idag ? "" : " a-overblik--en"}`}>
      {d.idag && <Idag liste={d.idag} />}
      <section aria-label="Tal"><ul className="a-tal-kort">{kort.map(([n, navn, to, search, handling]) => (
        <li key={navn}><Link to={to} search={search} className={handling && n > 0 ? "er-ny" : undefined}><b>{n.toLocaleString("da-DK")}</b><span>{navn}</span></Link></li>
      ))}</ul></section>
    </div>
  );
}

function Idag({ liste }) {
  return (
    <section className="a-kort a-idag" aria-labelledby="idag">
      <h2 id="idag">I dag</h2>
      <p className="a-graa" suppressHydrationWarning>{fmtDate(idag())}</p>
      {liste.length === 0 ? <p>Der er ingen bookinger i dag.</p> : (
        <ol>{liste.map((x) => (
          <li key={x.id}><Link to="/admin/bookinger" search={{ vis: "dag", id: x.id }}>
            <time dateTime={x.tid}>{(x.tid || "").replace(":", ".")}</time>
            <span><b>{x.fornavn}</b><small>{x.formaal || "Uden formål"}</small></span>
            <span className={`a-status a-status--${x.status === "Ny" ? "ny" : x.status === "Bekræftet" ? "ok" : "x"}`}>{x.status}</span>
          </Link></li>
        ))}</ol>
      )}
    </section>
  );
}

function Genveje({ mig }) {
  const g = [
    kan(mig, "produkter", "opret") && ["Tilføj produkt", "/admin/produkter/ny"],
    mig.maaSeBookinger && ["Se bookinger", "/admin/bookinger"],
    mig.maaSeHenvendelser && ["Se henvendelser", "/admin/henvendelser"],
    kan(mig, "aabningstider", "rediger") && ["Ret åbningstider", "/admin/aabningstider"],
  ].filter(Boolean);
  if (!g.length) return null;
  return <nav className="a-genveje" aria-label="Genveje"><h2>Genveje</h2><div className="a-knapper">{g.map(([n, to]) => <Link key={to} to={to} className="a-knap a-knap--let">{n}</Link>)}</div></nav>;
}

/** Kun CEO og Digital Arkitekt. Det, der ikke er koblet på, står som "Ikke opsat" */
function System({ d, mig }) {
  const R = ({ navn, tekst, status, vis }) => <li><span><b>{navn}</b><small>{tekst}</small></span><span className={`a-status a-status--${status}`}>{vis}</span></li>;
  return (
    <section className="a-kort" aria-labelledby="sys"><h2 id="sys">System</h2>
      <ul className="a-liste">
        <R navn="Backup" tekst="Lovable tager en backup af databasen hver dag, men hjemmesiden kan ikke aflæse tidspunktet, eller om den lykkedes. Se det i Lovable under More, Database, Manage og Backups." status="x" vis="Ses i Lovable" />
        <R navn="Fejl de sidste 24 timer" tekst="Når data hentes eller gemmes på serveren." status={d.fejl > 0 ? "fejl" : "ok"} vis={d.fejl > 0 ? antal(d.fejl, "fejl", "fejl") : "Ingen fejl"} />
        <R navn="E-mail" tekst="Hjemmesiden sender ikke mails til kunder eller personale endnu." status="x" vis="Ikke opsat" />
      </ul>
      <Link to="/admin/hjaelp" hash="backup" className="a-link">Sådan gendanner du en backup</Link>
      <Link to="/admin/testtilstand" className="a-link">Se testtilstand og mails</Link>
      {kan(mig, "teknik") && <Link to="/admin/system" className="a-link">Se systemstatus</Link>}
    </section>
  );
}
