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

const MENU = [
  ["/admin", "Forside", () => true],
  ["/admin/bookinger", "Bookinger", (m) => m.maaSeBookinger, "nyeBookinger"],
  ["/admin/henvendelser", "Henvendelser", (m) => m.maaSeHenvendelser, "nyeHenvendelser"],
  ["/admin/produkter", "Produkter", (m) => kan(m, "produkter")],
  ["/admin/aabningstider", "Åbningstider", (m) => kan(m, "aabningstider")],
  ["/admin/indhold", "Indhold", (m) => ["topbesked", "medarbejdere", "servicepriser", "nyheder", "kampagner"].some((o) => kan(m, o))],
  ["/admin/statistik", "Statistik", (m) => kan(m, "statistik")],
  ["/admin/brugere", "Brugere og adgang", (m) => kan(m, "brugere")],
  ["/admin/testtilstand", "Testtilstand", (m) => m.fuld],
  ["/admin/persondata", "Persondata", (m) => m.fuld],
  ["/admin/historik", "Historik", (m) => m.fuld || m.rolle === "butikschef"],
  ["/admin/log", "Log", (m) => kan(m, "log")],
  ["/admin/system", "Systemstatus", (m) => kan(m, "teknik")],
  ["/admin/hjaelp", "Hjælp", () => true],
  ["/admin/konto", "Min konto", () => true],
];

function Ramme() {
  const { mig } = Route.useRouteContext();
  saetIndhold(Route.useLoaderData().indhold);
  const test = useLoaderData({ from: "__root__", select: (d) => d?.til !== false });
  const sti = useRouterState({ select: (s) => s.location.pathname });
  const [aaben, setAaben] = useState(false);
  useEffect(() => setAaben(false), [sti]);
  useEffect(() => huskMig(mig), [mig]);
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
          {MENU.filter((m) => m[2](mig)).map(([to, navn, , tal]) => (
            <Link key={to} to={to} preload={false} activeOptions={{ exact: to === "/admin" }}>
              {navn}{tal && mig[tal] > 0 && <span className="a-tal">{mig[tal]}<span className="sr-only"> nye</span></span>}
            </Link>
          ))}
          <div className="a-hvem"><b>{mig.fornavn || mig.email}</b><span>{mig.rollenavn}</span><button type="button" className="a-link" onClick={() => ud()}>Log ud</button></div>
        </nav>
      </header>
      <div id="indhold-admin" className="a-indhold" tabIndex={-1}>
        {test && <p className="a-testlinje"><b>Testtilstand er slået til.</b> Bookinger og beskeder går ikke til butikken, og mails sendes kun til godkendte testadresser.</p>}
        <Outlet />
      </div>
      <Inaktiv onUd={ud} />
    </BekraeftLogin>
  );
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
