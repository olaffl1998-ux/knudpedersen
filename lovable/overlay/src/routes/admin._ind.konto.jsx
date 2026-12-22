import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import Telefon from "@/admin/Telefon";
import { tid } from "@/admin/navne";
import { glemMig, opdaterMig } from "@/admin/session";
import { Besked, GemKnap, KodeFelt, side, useHandling } from "@/admin/ui";
import { adminKald, fjernTelefon, gemAdgangskode, mineTelefoner } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/_ind/konto")({ loader: () => mineTelefoner(), staleTime: 0, ...side, component: Konto });
function Konto() {
  const telefoner = Route.useLoaderData();
  const { mig } = Route.useRouteContext();
  const router = useRouter();
  const [ny, setNy] = useState(false);
  const [password, setPassword] = useState("");
  const t = useHandling();
  const a = useHandling();
  const u = useHandling();
  const igen = async () => { await opdaterMig(); return router.invalidate({ sync: true }); };
  return (
    <>
      <h1>Min konto</h1>
      <p className="a-graa">{`${mig.fornavn} ${mig.efternavn}`.trim()}, {mig.email}. Rolle: {mig.rollenavn}.</p>
      <section className="a-kort"><h2>Tofaktorlogin</h2>
        <p>{telefoner.length ? "Du bekræfter med en kode fra telefonen, når du logger ind. Tilføj gerne en ekstra telefon, så du ikke bliver låst ude, hvis du mister den første." : "Gør dit login mere sikkert med en kode fra telefonen."}</p>
        {telefoner.length > 0 && <ul className="a-liste">{telefoner.map((f) => <li key={f.id}><span><b>{f.navn}</b><small>Tilføjet {tid(f.oprettet)}</small></span><button type="button" className="a-link a-link--fare" disabled={t.venter} onClick={() => t.koer(() => fjernTelefon({ data: { id: f.id } }), { ok: "Telefonen er fjernet.", efter: igen })}>Fjern</button></li>)}</ul>}
        <Besked status={t.status} />
        {ny ? <Telefon onFaerdig={async () => { setNy(false); t.setStatus({ ok: "Telefonen er tilføjet." }); await igen(); }} /> : <button type="button" className="a-knap a-knap--let" onClick={() => { t.setStatus(null); setNy(true); }}>Tilføj telefon</button>}
      </section>
      <section className="a-kort"><h2>Adgangskode</h2>
        <form onSubmit={(e) => { e.preventDefault(); a.koer(() => gemAdgangskode({ data: { password } }), { ok: "Adgangskoden er ændret, og du er logget ud på dine andre enheder.", efter: () => setPassword("") }); }}>
          <KodeFelt label="Ny adgangskode" autoComplete="new-password" minLength={12} required hjaelp="Mindst 12 tegn. Tre eller fire tilfældige ord er nemme at huske." value={password} onChange={(e) => setPassword(e.target.value)} />
          <Besked status={a.status} /><GemKnap venter={a.venter}>Skift adgangskode</GemKnap>
        </form>
      </section>
      <section className="a-kort"><h2>Enheder</h2><p>Log ud overalt, hvis du har mistet en telefon eller computer.</p><Besked status={u.status} />
        <GemKnap type="button" className="a-knap a-knap--let" venter={u.venter} tekst="Logger ud …" onClick={() => u.koer(() => adminKald({ data: { fn: "adm_log_ud_alle", args: { p_user: mig.id } } }), { efter: () => { glemMig(); window.location.assign("/admin/login"); } })}>Log ud af alle enheder</GemKnap>
      </section>
    </>
  );
}
