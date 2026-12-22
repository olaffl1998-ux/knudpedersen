import { useState } from "react";
import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { ROLLER, antal, dag, erFuld, idag, rollenavn, tid } from "@/admin/navne";
import { kan } from "@/admin/session";
import { Besked, Felt, GemKnap, Ingen, Vindue, data, kopier, side, useHandling } from "@/admin/ui";
import { adminKald } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/_ind/brugere/")({
  loader: async ({ context }) => (kan(context.mig, "brugere") ? data(await adminKald({ data: { fn: "adm_brugere" } })) : null),
  staleTime: 0,
  ...side,
  component: Brugere,
});
function Brugere() {
  const d = Route.useLoaderData();
  const router = useRouter();
  const [ny, setNy] = useState(false);
  const h = useHandling();
  if (!d) return <Ingen />;
  return (
    <>
      <div className="a-top"><h1>Brugere og adgang</h1><button type="button" className="a-knap" onClick={() => setNy(true)}>Invitér bruger</button></div>
      <ul className="a-raekker">{d.brugere.map((b) => {
        const lukket = !b.aktiv || b.udloebet;
        return (
          <li key={b.id}><Link to="/admin/brugere/$id" params={{ id: b.id }}>
            <span><b>{`${b.fornavn} ${b.efternavn}`.trim() || b.email}</b><small>{b.email}</small></span>
            <span>{rollenavn(b.rolle)}<small>{b.afvigelser.length > 0 ? <em className="a-afvig">{antal(b.afvigelser.length, "afvigelse", "afvigelser")} fra rollen</em> : b.slutdato ? `Slutter ${dag(b.slutdato, true)}` : b.sidstLogin ? `Sidst inde ${tid(b.sidstLogin)}` : "Ikke logget ind endnu"}</small></span>
            <span className={`a-status a-status--${lukket ? "x" : erFuld(b.rolle) && !b.tofaktor ? "ny" : "ok"}`}>{!b.aktiv ? "Deaktiveret" : b.udloebet ? "Udløbet" : erFuld(b.rolle) && !b.tofaktor ? "Mangler tofaktor" : "Aktiv"}</span>
          </Link></li>
        );
      })}</ul>
      {d.invitationer.length > 0 && (
        <section className="a-kort"><h2>Åbne invitationer</h2><Besked status={h.status} />
          <ul className="a-liste">{d.invitationer.map((i) => (
            <li key={i.id}><span><b>{i.email || "Første bruger"}</b><small>{rollenavn(i.rolle)}, udløber {tid(i.udloeber)}</small></span>
              <button type="button" className="a-link a-link--fare" disabled={h.venter} onClick={() => h.koer(() => adminKald({ data: { fn: "adm_invitation_fortryd", args: { p_id: i.id } } }), { ok: "Invitationen er trukket tilbage.", efter: () => router.invalidate({ sync: true }) })}>Træk tilbage</button></li>
          ))}</ul>
        </section>
      )}
      <section className="a-kort"><h2>Roller</h2><dl className="a-data">{ROLLER.map(([k, n, t]) => <div key={k}><dt>{n}</dt><dd>{t}</dd></div>)}</dl></section>
      {ny && <Inviter onLuk={() => { setNy(false); router.invalidate({ sync: true }); }} />}
    </>
  );
}
function Inviter({ onLuk }) {
  const [f, setF] = useState({ email: "", fornavn: "", efternavn: "", rolle: "gaest", slutdato: "" });
  const [link, setLink] = useState(null);
  const [kop, setKop] = useState("");
  const h = useHandling();
  const ret = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  if (link) return (
    <Vindue titel="Invitationen er klar" onLuk={onLuk}>
      <p>Send linket til {f.fornavn}. Det vises kun her, kan bruges én gang og udløber om 3 dage. {f.fornavn} vælger selv sin adgangskode.</p>
      <Felt label="Engangslink" readOnly value={link} onFocus={(e) => e.target.select()} />
      <p role="status" className="a-graa">{kop}</p>
      <div className="a-knapper"><button type="button" className="a-knap" autoFocus onClick={async () => setKop((await kopier(link)) ? "Linket er kopieret." : "Markér linket, og kopiér det selv.")}>Kopiér link</button><button type="button" className="a-knap a-knap--let" onClick={onLuk}>Færdig</button></div>
    </Vindue>
  );
  return (
    <Vindue titel="Invitér bruger" onLuk={onLuk}>
      <form onSubmit={(e) => { e.preventDefault(); h.koer(() => adminKald({ data: { fn: "adm_inviter", args: { p_email: f.email, p_fornavn: f.fornavn, p_efternavn: f.efternavn, p_rolle: f.rolle, p_slutdato: f.slutdato || null } } }), { efter: (r) => setLink(`${window.location.origin}/admin/invitation#${r.data}`) }); }}>
        <Felt label="E-mail" type="email" required autoFocus {...ret("email")} />
        <div className="a-to"><Felt label="Fornavn" required maxLength={80} {...ret("fornavn")} /><Felt label="Efternavn" maxLength={80} {...ret("efternavn")} /></div>
        <Felt som="select" label="Rolle" hjaelp={ROLLER.find((r) => r[0] === f.rolle)[2]} {...ret("rolle")}>{ROLLER.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</Felt>
        <Felt label="Slutdato" type="date" min={idag()} hjaelp="Valgfri. Brug den fx til vikarer og praktikanter." {...ret("slutdato")} />
        <Besked status={h.status} />
        <div className="a-knapper"><GemKnap venter={h.venter} tekst="Laver invitationen …">Lav invitation</GemKnap><button type="button" className="a-knap a-knap--let" onClick={onLuk}>Fortryd</button></div>
      </form>
    </Vindue>
  );
}
