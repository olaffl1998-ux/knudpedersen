import { useEffect, useState } from "react";
import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { LogoMark } from "@/components/LogoLoader";
import { glemMig, kan } from "@/admin/session";
import { antal, dag } from "@/admin/navne";
import { side } from "@/admin/ui";
import { adminKald } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/_ind/")({ ...side, component: Forside });

/** Godmorgen til kl. 10, goddag til kl. 18 og derefter godaften, altid efter dansk tid */
const hilsen = () => { const t = +new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Europe/Copenhagen" }).format(new Date()); return t >= 5 && t < 10 ? "Godmorgen" : t >= 10 && t < 18 ? "Goddag" : "Godaften"; };

function Forside() {
  const { mig } = Route.useRouteContext();
  const router = useRouter();
  // Skjoldet tegnes kun ved dagens første besøg. Siden kan bruges imens
  const [foerste] = useState(mig.foersteBesoegIdag);
  useEffect(() => { if (foerste) adminKald({ data: { fn: "adm_set_velkommen" } }).then(glemMig).catch(() => null); }, [foerste]);
  const nye = [mig.maaSeBookinger && mig.nyeBookinger > 0 && [antal(mig.nyeBookinger, "ny booking", "nye bookinger"), "/admin/bookinger"], mig.maaSeHenvendelser && mig.nyeHenvendelser > 0 && [antal(mig.nyeHenvendelser, "ny henvendelse", "nye henvendelser"), "/admin/henvendelser"]].filter(Boolean);
  const ser = mig.maaSeBookinger || mig.maaSeHenvendelser;
  return (
    <>
      <div className="a-velkommen">
        {foerste && <span className="kpl kpl--m" style={{ "--kpl-h": "56px" }}><LogoMark /></span>}
        <div>
          <h1 suppressHydrationWarning>{hilsen()}{mig.fornavn ? `, ${mig.fornavn}` : ""}</h1>
          {ser && (nye.length ? <p>Du har {nye.map(([t, to], i) => <span key={to}>{i > 0 && " og "}<Link to={to}>{t}</Link></span>)}.</p> : <p>Du er helt ajour.</p>)}
        </div>
      </div>
      {mig.beskeder.length > 0 && (
        <section className="a-kort" aria-labelledby="bsk"><h2 id="bsk">Beskeder om fuld adgang</h2>
          <ul className="a-liste">{mig.beskeder.map((b) => <li key={b.id}><span>{b.tekst}.</span><button type="button" className="a-link" onClick={async () => { await adminKald({ data: { fn: "adm_besked_laest", args: { p_id: b.id } } }); glemMig(); router.invalidate(); }}>Marker som læst</button></li>)}</ul>
        </section>
      )}
      <section className="a-kort"><h2>Din adgang</h2>
        <p>Du er logget ind som <b>{mig.rollenavn}</b>{mig.slutdato ? `. Din adgang slutter ${dag(mig.slutdato)}` : ""}.</p>
        {["produkter", "nyheder", "aabningstider", "statistik"].some((o) => kan(mig, o)) && <p className="a-graa">Produkter, nyheder, åbningstider og statistik kommer i næste trin. Rolex-indhold er låst for alle.</p>}
      </section>
    </>
  );
}
