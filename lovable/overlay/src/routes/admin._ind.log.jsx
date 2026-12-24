import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { HOEJTID } from "@/admin/aendring";
import { handlingsnavn, omraadenavn, rollenavn, tid } from "@/admin/navne";
import { kan } from "@/admin/session";
import { Besked, GemKnap, Ingen, data, side, useHandling } from "@/admin/ui";
import { adminKald } from "@/lib/admin-fns";

const hent = (foer) => adminKald({ data: { fn: "adm_log", args: { p_foer: foer ?? null, p_antal: 50 } } });
export const Route = createFileRoute("/admin/_ind/log")({
  loader: async ({ context }) => (kan(context.mig, "log") ? data(await hent()) : null),
  staleTime: 0,
  ...side,
  component: Log,
});
const NAVN = { bruger: "Bruger", rolle: "Rolle", fra: "Fra", til: "Til", email: "E-mail", slutdato: "Slutdato", antal: "Antal", type: "Type", status: "Status", id: "Nr.", session: "Login-nr.", foer: "Før", efter: "Nu", effekt: "Effekt" };
function detaljer(d) {
  const { ret, tilladt, ...r } = d || {};
  const l = Object.entries(r).filter(([, v]) => v !== null && v !== "").map(([k, v]) => `${NAVN[k] ?? k}: ${["rolle", "fra", "til"].includes(k) ? rollenavn(v) : HOEJTID[v] ?? v}`);
  if (ret) { const [o, h] = ret.split("."); l.push(`${omraadenavn(o)}: ${handlingsnavn(h).toLowerCase()} ${tilladt ? "tilladt" : "ikke tilladt"}`); }
  return l.join(" · ");
}
function Log() {
  const foerste = Route.useLoaderData();
  const [flere, setFlere] = useState([]);
  const [slut, setSlut] = useState((foerste?.length ?? 0) < 50);
  const h = useHandling();
  if (!foerste) return <Ingen />;
  const alle = [...foerste, ...flere];
  return (
    <>
      <h1>Log</h1>
      <p className="a-graa">Viser login, ændringer af adgang, eksport og sletninger. Ingen kan rette eller slette i loggen.</p>
      <div className="a-tabel a-kort" tabIndex={0} role="region" aria-label="Log"><table className="a-log">
        <thead><tr><th scope="col">Tid</th><th scope="col">Hvem</th><th scope="col">Handling</th><th scope="col">Detaljer</th></tr></thead>
        <tbody>{alle.map((r) => <tr key={r.id}><td>{tid(r.tid)}</td><td>{r.bruger || "Ukendt"}</td><td>{r.handling[0].toUpperCase() + r.handling.slice(1)}</td><td>{detaljer(r.detaljer)}</td></tr>)}</tbody>
      </table></div>
      <Besked status={h.status} />
      {!slut && <GemKnap type="button" className="a-knap a-knap--let" venter={h.venter} tekst="Henter …" onClick={() => h.koer(() => hent(alle.at(-1).id), { efter: (r) => { setFlere([...flere, ...r.data]); if (r.data.length < 50) setSlut(true); } })}>Vis flere</GemKnap>}
    </>
  );
}
