import { useState } from "react";
import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { HANDLINGER, OMRAADER, ROLLER, antal, dag, erFuld, idag, omraadenavn, rollenavn, tid } from "@/admin/navne";
import { kan, opdaterMig } from "@/admin/session";
import { Besked, Felt, GemKnap, Ingen, data, side, useHandling } from "@/admin/ui";
import { adminKald } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/_ind/brugere/$id")({
  loader: async ({ context }) => (kan(context.mig, "brugere") ? data(await adminKald({ data: { fn: "adm_brugere" } })) : null),
  staleTime: 0,
  ...side,
  component: Bruger,
});
const kald = (fn, args) => () => adminKald({ data: { fn, args } });

function Bruger() {
  const d = Route.useLoaderData();
  const { id } = Route.useParams();
  const { mig } = Route.useRouteContext();
  if (!d) return <Ingen />;
  const b = d.brugere.find((x) => x.id === id);
  const tilbage = <Link to="/admin/brugere" className="a-link">Alle brugere</Link>;
  if (!b) return <div className="a-kort a-tom"><h1>Brugeren findes ikke</h1>{tilbage}</div>;
  const migSelv = b.id === mig.id;
  return (
    <>
      {tilbage}
      <h1>{`${b.fornavn} ${b.efternavn}`.trim() || b.email}</h1>
      <p className="a-graa">{b.email}. {b.sidstLogin ? `Sidst logget ind ${tid(b.sidstLogin)}` : "Ikke logget ind endnu"}. {b.tofaktor ? "Tofaktorlogin er slået til" : "Tofaktorlogin er ikke sat op"}.</p>
      {b.afvigelser.length > 0 && <p className="a-besked a-besked--afvig">{antal(b.afvigelser.length, "rettighed", "rettigheder")} afviger fra rollen {rollenavn(b.rolle)}: {b.afvigelser.map((a) => `${omraadenavn(a.omraade)} (${HANDLINGER.find((h) => h[0] === a.handling)?.[1].toLowerCase()} ${a.tilladt ? "tilføjet" : "fjernet"})`).join(", ")}.</p>}
      {migSelv && <p className="a-besked">Det er dig selv. Du kan ikke ændre din egen adgang. Bed en anden med fuld adgang om det.</p>}
      {!migSelv && <Rolle b={b} />}
      {erFuld(b.rolle) ? <section className="a-kort"><h2>Rettigheder</h2><p>{rollenavn(b.rolle)} har fuld adgang til alle områder undtagen Rolex-indhold, som er låst for alle.</p></section>
        : <Rettigheder key={JSON.stringify(b.afvigelser) + b.rolle} b={b} standard={d.standard[b.rolle] ?? []} laast={migSelv} />}
      {!migSelv && <Adgang b={b} />}
    </>
  );
}

function Rolle({ b }) {
  const router = useRouter();
  const [rolle, setRolle] = useState(b.rolle);
  const [slut, setSlut] = useState(b.slutdato || "");
  const r = useHandling();
  const s = useHandling();
  const igen = async () => { await opdaterMig(); return router.invalidate({ sync: true }); };
  return (
    <section className="a-kort"><h2>Rolle og slutdato</h2>
      <div className="a-to a-to--luft">
        <form onSubmit={(e) => { e.preventDefault(); r.koer(kald("adm_skift_rolle", { p_user: b.id, p_rolle: rolle }), { ok: "Rollen er ændret.", efter: igen }); }}>
          <Felt som="select" label="Rolle" hjaelp={ROLLER.find((x) => x[0] === rolle)?.[2]} value={rolle} onChange={(e) => setRolle(e.target.value)}>{ROLLER.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</Felt>
          {rolle !== b.rolle && <p className="a-graa">{b.afvigelser.length > 0 && "Tilpassede rettigheder nulstilles. "}{erFuld(rolle) && !erFuld(b.rolle) && "Brugeren får fuld adgang til alt, og alle CEO'er får besked. "}{!erFuld(rolle) && erFuld(b.rolle) && "Brugeren mister fuld adgang, og alle CEO'er får besked."}</p>}
          <Besked status={r.status} /><GemKnap venter={r.venter} disabled={r.venter || rolle === b.rolle}>Skift rolle</GemKnap>
        </form>
        <form onSubmit={(e) => { e.preventDefault(); s.koer(kald("adm_saet_slutdato", { p_user: b.id, p_dato: slut || null }), { ok: slut ? `Adgangen slutter ${dag(slut)}.` : "Slutdatoen er fjernet.", efter: igen }); }}>
          <Felt label="Slutdato" type="date" min={idag()} hjaelp="Sidste dag med adgang. Lad feltet stå tomt, hvis adgangen ikke skal slutte." value={slut} onChange={(e) => setSlut(e.target.value)} />
          <Besked status={s.status} /><GemKnap venter={s.venter} disabled={s.venter || slut === (b.slutdato || "")}>Gem slutdato</GemKnap>
        </form>
      </div>
    </section>
  );
}

function Rettigheder({ b, standard, laast }) {
  const router = useRouter();
  const std = new Set(standard);
  const nu = (k) => { const a = b.afvigelser.find((x) => `${x.omraade}.${x.handling}` === k); return a ? a.tilladt : std.has(k); };
  const [ny, setNy] = useState({});
  const [gemt, setGemt] = useState(0);
  const h = useHandling();
  const vaerdi = (k) => ny[k] ?? nu(k);
  const aendret = Object.keys(ny).filter((k) => ny[k] !== nu(k));
  const alle = OMRAADER.flatMap(([o]) => HANDLINGER.map(([x]) => `${o}.${x}`));
  const afvig = alle.filter((k) => vaerdi(k) !== std.has(k));
  const gem = () => h.koer(async () => {
    for (let i = gemt; i < aendret.length; i++) {
      setGemt(i);
      const [o, x] = aendret[i].split(".");
      const r = await adminKald({ data: { fn: "adm_saet_rettighed", args: { p_user: b.id, p_omraade: o, p_handling: x, p_tilladt: ny[aendret[i]] } } });
      if (!r.ok) return r;
    }
    return { ok: true };
  }, { ok: "Rettighederne er gemt.", efter: async () => { await opdaterMig(); return router.invalidate({ sync: true }); } });
  return (
    <section className="a-kort"><h2>Rettigheder</h2>
      <p>Felter med guldkant afviger fra rollen {rollenavn(b.rolle)}. Rolex-indhold er låst for alle og kan ikke vælges.</p>
      <div className="a-tabel" tabIndex={0} role="region" aria-label="Rettigheder for hvert område">
        <table>
          <thead><tr><th scope="col">Område</th>{HANDLINGER.map(([k, n]) => <th key={k} scope="col">{n}</th>)}</tr></thead>
          <tbody>{OMRAADER.map(([o, n]) => <tr key={o}><th scope="row">{n}</th>{HANDLINGER.map(([x, hn]) => {
            const k = `${o}.${x}`, v = vaerdi(k), af = v !== std.has(k);
            return <td key={x} className={af ? "a-af" : undefined}><input type="checkbox" aria-label={`${n}: ${hn}${af ? " (afviger fra rollen)" : ""}`} checked={v} disabled={laast || h.venter} onChange={(e) => { setGemt(0); setNy({ ...ny, [k]: e.target.checked }); }} /></td>;
          })}</tr>)}</tbody>
        </table>
      </div>
      <Besked status={h.status} />
      {!laast && <div className="a-knapper">
        <GemKnap type="button" venter={h.venter} disabled={h.venter || aendret.length === 0} fremdrift={aendret.length > 1 ? { done: gemt, total: aendret.length, unit: "rettigheder" } : undefined} onClick={gem}>Gem rettigheder</GemKnap>
        {afvig.length > 0 && <button type="button" className="a-knap a-knap--let" disabled={h.venter} onClick={() => { setGemt(0); setNy(Object.fromEntries(alle.map((k) => [k, std.has(k)]))); }}>Sæt tilbage til rollens standard</button>}
      </div>}
    </section>
  );
}

function Adgang({ b }) {
  const router = useRouter();
  const [spoerg, setSpoerg] = useState(null);
  const h = useHandling();
  const igen = async () => { setSpoerg(null); await opdaterMig(); return router.invalidate({ sync: true }); };
  const navn = b.fornavn || b.email;
  const valg = [
    ["ud", "Log ud af alle enheder", `${navn} bliver logget ud på alle enheder (${b.enheder}) og skal logge ind igen.`, "adm_log_ud_alle", {}, `${navn} er logget ud af alle enheder.`],
    b.tofaktor && ["to", "Nulstil tofaktorlogin", `Brug den, hvis ${navn} har mistet sin telefon. ${navn} bliver logget ud og skal sætte en ny telefon op. Vær sikker på, at det er ${navn}, der beder om det.`, "adm_nulstil_tofaktor", {}, "Tofaktorlogin er nulstillet."],
    b.aktiv ? ["de", "Deaktivér", `${navn} mister adgangen med det samme, men kan aktiveres igen.`, "adm_saet_aktiv", { p_aktiv: false }, `${navn} er deaktiveret.`] : ["ak", "Aktivér igen", `${navn} får sin adgang tilbage.`, "adm_saet_aktiv", { p_aktiv: true }, `${navn} er aktiveret.`],
    ["fj", "Fjern bruger", `${navn} fjernes for altid og skal inviteres igen for at få adgang. Loggen bliver stående.`, "adm_fjern_bruger", {}, null],
  ].filter(Boolean);
  return (
    <section className="a-kort"><h2>Adgang og enheder</h2>
      <div className="a-knapper">{valg.map((v) => <button key={v[0]} type="button" className={`a-knap a-knap--let${v[0] === "fj" ? " a-knap--roed" : ""}`} aria-expanded={spoerg?.[0] === v[0]} onClick={() => { h.setStatus(null); setSpoerg(v); }}>{v[1]}</button>)}</div>
      {spoerg && <div className="a-advarsel" role="alert"><p>{spoerg[2]}</p><div className="a-knapper">
        <GemKnap type="button" className={`a-knap${spoerg[0] === "fj" ? " a-knap--fare" : ""}`} venter={h.venter} tekst="Et øjeblik …" onClick={() => h.koer(kald(spoerg[3], { p_user: b.id, ...spoerg[4] }), { ok: spoerg[5], efter: () => (spoerg[0] === "fj" ? router.navigate({ to: "/admin/brugere" }) : igen()) })}>{spoerg[1]}</GemKnap>
        <button type="button" className="a-knap a-knap--let" onClick={() => setSpoerg(null)}>Fortryd</button></div></div>}
      <Besked status={h.status} />
    </section>
  );
}
