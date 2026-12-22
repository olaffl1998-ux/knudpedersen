import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { tid } from "@/admin/navne";
import { Besked, GemKnap, Ingen, KodeFelt, Felt, data, side, useHandling } from "@/admin/ui";
import { adminKald } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/_ind/testtilstand")({
  loader: async ({ context }) => (context.mig.fuld ? data(await adminKald({ data: { fn: "adm_testtilstand" } })) : null),
  staleTime: 0,
  ...side,
  component: Testtilstand,
});
const kald = (fn, args) => adminKald({ data: { fn, args } });

function Testtilstand() {
  const d = Route.useLoaderData();
  const { mig } = Route.useRouteContext();
  if (!d) return <Ingen />;
  return (
    <>
      <h1>Testtilstand</h1>
      <Status d={d} />
      {!mig.mailOpsat && <section className="a-kort"><h2>E-mail er ikke sat op</h2><p>Hverken kunder eller butik får mails endnu. Giv selv kunden besked, når du bekræfter, flytter eller aflyser en booking, og hold øje med nye henvendelser i menuen.</p><p className="a-graa">Den, der sætter e-mail op, skal bruge en nøgle fra mailtjenesten Resend og en afsenderadresse. De lægges i Lovable, aldrig her.</p></section>}
      <Kode sat={d.kodeSat} />
      <Adresser liste={d.adresser} />
      <Mails liste={d.mails} />
    </>
  );
}

function Status({ d }) {
  const router = useRouter();
  const h = useHandling();
  const skift = () => h.koer(() => kald("adm_testtilstand_saet", { p_til: !d.til }), { ok: d.til ? "Testtilstand er slået fra" : "Testtilstand er slået til", efter: () => router.invalidate({ sync: true }) });
  return (
    <section className="a-kort">
      <div className="a-top"><h2>Testtilstand er slået {d.til ? "til" : "fra"}</h2><span className={`a-status a-status--${d.til ? "ok" : "fejl"}`}>{d.til ? "Til" : "Fra"}</span></div>
      <ul className="a-punkter">
        <li>Hele hjemmesiden kræver en adgangskode.</li>
        <li>Siderne med booking og beskeder viser, at intet sendes til butikken.</li>
        <li>Bookinger og beskeder går ikke til butikken.</li>
        <li>Mails sendes kun til adresserne nedenfor.</li>
      </ul>
      {d.til && !d.lanceret ? <p className="a-graa">Den kan først slås fra, når siden lanceres.</p> : <GemKnap type="button" className="a-knap a-knap--let" venter={h.venter} onClick={skift}>{d.til ? "Slå testtilstand fra" : "Slå testtilstand til"}</GemKnap>}
      <Besked status={h.status} />
    </section>
  );
}
function Kode({ sat }) {
  const router = useRouter();
  const [kode, setKode] = useState("");
  const h = useHandling();
  return (
    <section className="a-kort">
      <h2>Adgangskode til testsiden</h2>
      <p>{sat ? "Der er valgt en adgangskode. Vælger du en ny, skal alle inviterede bruge den nye." : "Der er ikke valgt en adgangskode endnu. Indtil da kan kun brugere af admin se testsiden."} Brug ikke din egen adgangskode, for du skal dele den med dem, du inviterer.</p>
      <form method="post" onSubmit={(e) => { e.preventDefault(); h.koer(() => kald("adm_testside_kode", { p_kode: kode }), { ok: "Adgangskoden til testsiden er gemt", efter: () => { setKode(""); return router.invalidate({ sync: true }); } }); }}>
        <KodeFelt label={sat ? "Ny adgangskode til testsiden" : "Adgangskode til testsiden"} hjaelp="Mindst 8 tegn. Den kan ikke vises igen, så skriv den ned." autoComplete="new-password" required minLength={8} maxLength={72} value={kode} onChange={(e) => setKode(e.target.value)} />
        <Besked status={h.status} />
        <GemKnap venter={h.venter}>Gem adgangskoden</GemKnap>
      </form>
    </section>
  );
}
function Adresser({ liste }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const h = useHandling();
  const efter = () => router.invalidate({ sync: true });
  return (
    <section className="a-kort">
      <h2>Godkendte testadresser</h2>
      <p>{liste.length ? "Kun disse adresser kan få mails fra siden." : "Der er ingen adresser endnu, så ingen kan få mails fra siden."}</p>
      {liste.length > 0 && <ul className="a-liste">{liste.map((e) => <li key={e}><span className="a-bryd">{e}</span><button type="button" className="a-link" disabled={h.venter} aria-label={`Fjern ${e}`} onClick={() => h.koer(() => kald("adm_testadresse", { p_email: e, p_fjern: true }), { ok: "Adressen er fjernet", efter })}>Fjern</button></li>)}</ul>}
      <form method="post" noValidate onSubmit={(e) => { e.preventDefault(); h.koer(() => kald("adm_testadresse", { p_email: email }), { ok: "Adressen er tilføjet", efter: () => { setEmail(""); return efter(); } }); }}>
        <Felt label="Ny testadresse" type="email" autoComplete="off" autoCapitalize="none" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Besked status={h.status} />
        <GemKnap venter={h.venter}>Tilføj adresse</GemKnap>
      </form>
    </section>
  );
}
function Mails({ liste }) {
  return (
    <section className="a-kort">
      <h2>Mails</h2>
      <p>{liste.length ? "De seneste 50 mails, også dem, der ikke er sendt." : "Der er ingen mails endnu."} Mailens tekst gemmes ikke her.</p>
      {liste.length > 0 && <ul className="a-liste">{liste.map((m) => <li key={m.id}><span className="a-bryd"><b>{m.type}</b><small>{m.til} · {tid(m.tid)}</small></span><span className={`a-status a-status--${m.status === "sendt" ? "ok" : m.status === "fejlede" ? "fejl" : "x"}`}>{m.status}</span></li>)}</ul>}
    </section>
  );
}
