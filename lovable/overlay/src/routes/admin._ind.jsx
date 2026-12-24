import { useCallback, useEffect, useState } from "react";
import { Link, Outlet, createFileRoute, useLoaderData, useRouter, useRouterState } from "@tanstack/react-router";
import { glemMig, huskMig, kan, kraevLogin } from "@/admin/session";
import { BekraeftLogin, Skjold, Vindue, side } from "@/admin/ui";
import { holdLogin, logUd } from "@/lib/admin-fns";
import { hentIndhold } from "@/lib/server-fns";
import { saetIndhold } from "@/data/indhold";

/** Kræver login. Menuen viser kun det, brugeren har adgang til, og databasen kontrollerer rettigheden igen ved hvert opslag */
export const Route = createFileRoute("/admin/_ind")({
  beforeLoad: kraevLogin,
  // Åbningstiderne bruges flere steder i admin. De hentes igen, når noget er gemt
  loader: async () => ({ indhold: await hentIndhold().catch(() => null) }),
  staleTime: 60_000,
  ...side,
  component: Ramme,
});

/** Tallene i menuen er kun det, der kræver handling: nye bookinger og nye henvendelser. Tomme grupper vises ikke */
const MENU = [
  ["Daglig drift", [
    ["/admin", "Forside", () => true],
    ["/admin/bookinger", "Bookinger", (m) => m.maaSeBookinger, "nyeBookinger"],
    ["/admin/henvendelser", "Henvendelser", (m) => m.maaSeHenvendelser, "nyeHenvendelser"],
  ]],
  ["Butik", [
    ["/admin/produkter", "Produkter", (m) => kan(m, "produkter")],
    ["/admin/aabningstider", "Åbningstider", (m) => kan(m, "aabningstider")],
    ["/admin/indhold", "Indhold", (m) => ["topbesked", "medarbejdere", "servicepriser", "nyheder", "kampagner"].some((o) => kan(m, o))],
    ["/admin/hoejtid", "Højtidseffekter", (m) => kan(m, "teknik")],
  ]],
  ["Indsigt", [
    ["/admin/statistik", "Statistik", (m) => kan(m, "statistik")],
    ["/admin/historik", "Historik", (m) => m.fuld || m.rolle === "butikschef"],
  ]],
  ["System", [
    ["/admin/brugere", "Brugere og adgang", (m) => kan(m, "brugere")],
    ["/admin/persondata", "Persondata", (m) => m.fuld],
    ["/admin/log", "Log", (m) => kan(m, "log")],
    ["/admin/system", "Systemstatus", (m) => kan(m, "teknik")],
    ["/admin/testtilstand", "Testtilstand", (m) => m.fuld],
  ]],
];

function Ramme() {
  const { mig } = Route.useRouteContext();
  saetIndhold(Route.useLoaderData().indhold);
  const test = useLoaderData({ from: "__root__", select: (d) => d?.til !== false });
  const sti = useRouterState({ select: (s) => s.location.pathname });
  const [aaben, setAaben] = useState(false);
  useEffect(() => setAaben(false), [sti]);
  useEffect(() => huskMig(mig), [mig]);
  // Koden til de sider, brugeren må se, hentes på forhånd, når den første side er klar. Så venter det første klik kun på tallene
  const router = useRouter();
  useEffect(() => {
    const hent = async () => {
      const stier = [...MENU.flatMap(([, p]) => p.filter((m) => m[2](mig)).map((m) => m[0])), ...(kan(mig, "produkter") ? ["/admin/produkter/$nr"] : []), "/admin/konto", "/admin/hjaelp"];
      for (const s of stier) { const r = router.routesByPath[s]; if (r) await Promise.resolve(router.loadRouteChunk(r)).catch(() => null); }
    };
    const ur = setTimeout(hent, 400);
    return () => clearTimeout(ur);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);
  const ud = useCallback(async (grund) => {
    await logUd().catch(() => null);
    glemMig();
    window.location.assign(`/admin/login${grund ? "?grund=inaktiv" : ""}`);
  }, []);
  return (
    <BekraeftLogin mig={mig}>
      <a className="skip" href="#indhold-admin">Gå til indhold</a>
      <header className="a-side">
        <div className="a-side__top">
          <Link to="/admin" className="a-navn" aria-label="Knud Pedersen admin, forside"><Skjold h={40} /><span>Knud Pedersen<small>Admin</small></span></Link>
          <button type="button" className="a-menu" aria-expanded={aaben} aria-controls="a-nav" onClick={() => setAaben(!aaben)}>{aaben ? "Luk" : "Menu"}</button>
        </div>
        <nav id="a-nav" aria-label="Admin" className={aaben ? "er-aaben" : ""}>
          {/* Et almindeligt link i en ny fane: siden hentes fra serveren, og admin bliver stående, hvor man var */}
          <a href="/" target="_blank" rel="noopener" className="a-tilside">Se hjemmesiden<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M6 3H3v10h10v-3M9 2.5h4.5V7M13.5 2.5 7.5 8.5" /></svg><span className="sr-only"> (åbner i en ny fane)</span></a>
          {MENU.map(([gruppe, punkter]) => [gruppe, punkter.filter((m) => m[2](mig))]).filter(([, p]) => p.length).map(([gruppe, punkter], i) => (
            <div key={gruppe} role="group" aria-labelledby={`a-g${i}`} className="a-gruppe"><p id={`a-g${i}`}>{gruppe}</p>
              {punkter.map(([to, navn, , tal]) => (
                <Link key={to} to={to} preload="intent" activeOptions={{ exact: to === "/admin" }}>
                  {navn}{tal && mig[tal] > 0 && <span className="a-tal">{mig[tal]}<span className="sr-only"> nye</span></span>}
                </Link>
              ))}
            </div>
          ))}
          <div className="a-hvem">
            <p><b>{mig.fornavn || mig.email}</b> <span>{mig.rollenavn}</span></p>
            <Link to="/admin/konto" preload={false}>Min konto</Link>
            <Link to="/admin/hjaelp" preload={false}>Hjælp</Link>
            <button type="button" onClick={() => ud()}>Log ud</button>
          </div>
        </nav>
      </header>
      <div className="a-hoved">
        <Bjaelke test={test} mail={mig.mailOpsat} fuld={mig.fuld} />
        <div id="indhold-admin" className="a-indhold" tabIndex={-1}><Outlet /></div>
      </div>
      <Inaktiv onUd={ud} />
    </BekraeftLogin>
  );
}

/** Én smal linje med det, alle skal vide. Forklaringen står under Testtilstand for fuld adgang og under Hjælp for resten */
function Bjaelke({ test, mail, fuld }) {
  const dele = [test && "Testtilstand", !mail && "E-mail ikke opsat"].filter(Boolean);
  if (!dele.length) return null;
  return <p className="a-testlinje" role="note"><b>{dele.join(" · ")}</b> <Link to={fuld ? "/admin/testtilstand" : "/admin/hjaelp"} hash={fuld ? undefined : "test"} preload={false}>Se detaljer</Link></p>;
}

/** Log ud efter 30 minutter uden aktivitet, med en advarsel 2 minutter før. Gælder på tværs af åbne faner */
const MIN = 60_000;
function Inaktiv({ onUd }) {
  const router = useRouter();
  const [rest, setRest] = useState(null);
  useEffect(() => {
    let sidst = Date.now(), sendt = Date.now();
    const laes = () => { try { return Math.max(sidst, +localStorage.getItem("kp-admin-aktiv") || 0); } catch { return sidst; } };
    const roert = () => {
      const nu = Date.now();
      if (nu - laes() > 28 * MIN) return; // advarslen er fremme: kun knappen tæller
      if (nu - sidst > 5000) { try { localStorage.setItem("kp-admin-aktiv", String(nu)); } catch { /* privat vindue */ } }
      sidst = nu;
      if (nu - sendt > 5 * MIN) { sendt = nu; holdLogin().catch(() => null); }
    };
    try { localStorage.setItem("kp-admin-aktiv", String(sidst)); } catch { /* privat vindue */ }
    const ur = setInterval(() => {
      const v = Date.now() - laes();
      if (v >= 30 * MIN) { clearInterval(ur); onUd("inaktiv"); } else setRest(v >= 28 * MIN ? Math.ceil((30 * MIN - v) / 1000) : null);
    }, 1000);
    const ev = ["pointerdown", "keydown", "scroll", "touchstart"];
    ev.forEach((e) => window.addEventListener(e, roert, { passive: true, capture: true }));
    const bliv = () => { sidst = Date.now(); sendt = sidst; try { localStorage.setItem("kp-admin-aktiv", String(sidst)); } catch { /* privat vindue */ } setRest(null); holdLogin().then((r) => { if (!r.ok) onUd("inaktiv"); }).catch(() => null); };
    window.addEventListener("kp-bliv", bliv);
    return () => { clearInterval(ur); ev.forEach((e) => window.removeEventListener(e, roert, { capture: true })); window.removeEventListener("kp-bliv", bliv); };
  }, [onUd, router]);
  if (rest === null) return null;
  const bliv = () => window.dispatchEvent(new Event("kp-bliv"));
  return (
    <Vindue titel="Er du der stadig?" onLuk={bliv}>
      <p>Du bliver logget ud om {rest > 60 ? "under 2 minutter" : `${rest} sekunder`}, fordi der ikke har været aktivitet. Gem det, du er i gang med.</p>
      <div className="a-knapper"><button type="button" className="a-knap" autoFocus onClick={bliv}>Bliv logget ind</button><button type="button" className="a-knap a-knap--let" onClick={() => onUd()}>Log ud nu</button></div>
    </Vindue>
  );
}
