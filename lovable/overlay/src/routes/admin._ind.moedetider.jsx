import { useState } from "react";
import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { fmtDate, idag } from "@/admin/navne";
import { kan } from "@/admin/session";
import { Besked, Felt, GemKnap, Ingen, data, side, useHandling } from "@/admin/ui";
import { fmtTime } from "@/data/hours";
import { fjernSpaerring, gemMoeder, hentMoeder, spaerTid } from "@/lib/booking-fns";

export const Route = createFileRoute("/admin/_ind/moedetider")({
  loader: async ({ context }) => (kan(context.mig, "aabningstider", "rediger") ? data(await hentMoeder()) : null),
  staleTime: 0,
  ...side,
  component: Moedetider,
});

function Moedetider() {
  const d = Route.useLoaderData();
  if (!d) return <Ingen />;
  return (
    <>
      <div className="a-top"><h1>Mødetider</h1><Link to="/admin/bookinger" className="a-knap a-knap--let">Til bookinger</Link></div>
      <p>Reglerne gælder både bookingen på /book-tid, Rolex-bookingen og de bookinger, personalet opretter.</p>
      <Regler key={JSON.stringify({ ...d, spaerringer: 0 })} d={d} />
      <Spaerringer liste={d.spaerringer} />
    </>
  );
}

function Regler({ d }) {
  const router = useRouter();
  const [f, setF] = useState({ laengde: d.laengde, pause: d.pause, samtidige: d.samtidige, varsel: d.varsel / 60, foerste: d.foerste || "", sidste: d.sidste || "", butik_mail: d.butik_mail || "" });
  const h = useHandling();
  const felt = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const gem = () => h.koer(() => gemMoeder({ data: { ...f, laengde: +f.laengde, pause: +f.pause, samtidige: +f.samtidige, varsel: Math.round(+f.varsel * 60) } }), { ok: "Mødetiderne er gemt og gælder med det samme.", efter: () => router.invalidate({ sync: true }) });
  return (
    <form className="a-kort" noValidate onSubmit={(e) => { e.preventDefault(); gem(); }}>
      <h2>Regler for booking</h2>
      <div className="a-to">
        <Felt label="Mødelængde i minutter" type="number" min={15} max={240} step={5} inputMode="numeric" {...felt("laengde")} />
        <Felt label="Pause mellem møder i minutter" type="number" min={0} max={120} step={5} inputMode="numeric" {...felt("pause")} />
        <Felt label="Første mødetid" type="time" step={300} hjaelp="Tomt felt: fra butikken åbner." {...felt("foerste")} />
        <Felt label="Sidste mødetid" type="time" step={300} hjaelp="Tomt felt: så længe mødet når at slutte før lukketid." {...felt("sidste")} />
        <Felt label="Antal møder på samme tid" type="number" min={1} max={20} inputMode="numeric" {...felt("samtidige")} />
        <Felt label="Korteste varsel i timer" type="number" min={0} max={336} step={0.5} inputMode="decimal" hjaelp="Så lang tid i forvejen skal et møde senest bookes." {...felt("varsel")} />
      </div>
      <Felt label="Mail til butikken om nye bookinger og henvendelser" type="email" autoComplete="off" autoCapitalize="none" hjaelp={!d.mailOpsat ? "E-mail er ikke sat op endnu, så der sendes ingen mails." : d.testtilstand ? "I testtilstand sendes der kun, hvis adressen også er godkendt under Testtilstand." : "Tomt felt: butikken får ingen mails."} {...felt("butik_mail")} />
      <p className="a-graa">Bookinger, der allerede er lavet, ændres ikke.</p>
      <Besked status={h.status} />
      <GemKnap venter={h.venter}>Gem mødetider</GemKnap>
    </form>
  );
}

function Spaerringer({ liste }) {
  const router = useRouter();
  const [f, setF] = useState({ dato: "", hele: false, fra: "", til: "", grund: "" });
  const [ramt, setRamt] = useState(null);
  const h = useHandling();
  const felt = (k) => ({ value: f[k], onChange: (e) => { setRamt(null); setF({ ...f, [k]: e.target.value }); } });
  const spaer = (alligevel) => h.koer(async () => {
    if (!f.dato || (!f.hele && (!f.fra || !f.til))) return { ok: false, fejl: "Vælg en dato og et tidsrum." };
    return spaerTid({ data: { dato: f.dato, fra: f.hele ? "00:00" : f.fra, til: f.hele ? "24:00" : f.til, grund: f.grund, alligevel } });
  }, { efter: async (r) => { if (!r.data.gemt) { setRamt(r.data.bookinger); return; } setRamt(null); setF({ dato: "", hele: false, fra: "", til: "", grund: "" }); await router.invalidate({ sync: true }); } }).then((r) => { if (r?.data?.gemt) h.setStatus({ ok: r.data.bookinger.length ? "Tidsrummet er spærret. Bookingerne ligger der stadig, så flyt eller aflys dem selv." : "Tidsrummet er spærret." }); });
  return (
    <section className="a-kort">
      <h2>Spærrede tider</h2>
      <p>Spær et tidsrum, fx ved et personalemøde. Kunderne kan ikke booke det, men ser ikke grunden.</p>
      {liste.length > 0 && <ul className="a-liste">{liste.map((s) => <li key={s.id}><span className="a-bryd"><b>{fmtDate(s.dato, false, { year: true })}</b><small>{s.fra === "00:00" && s.til === "24:00" ? "Hele dagen" : `kl. ${fmtTime(s.fra)}–${fmtTime(s.til)}`}{s.grund ? ` · ${s.grund}` : ""}</small></span><button type="button" className="a-link" disabled={h.venter} aria-label={`Fjern spærringen ${fmtDate(s.dato, false, { cap: false })}`} onClick={() => h.koer(() => fjernSpaerring({ data: { id: s.id } }), { ok: "Spærringen er fjernet.", efter: () => router.invalidate({ sync: true }) })}>Fjern</button></li>)}</ul>}
      <form noValidate onSubmit={(e) => { e.preventDefault(); spaer(false); }}>
        <div className="a-to">
          <Felt label="Dato" type="date" min={idag()} {...felt("dato")} />
          <Felt label="Grund (valgfrit)" hjaelp="Kun personalet kan se den." maxLength={200} autoComplete="off" {...felt("grund")} />
          {!f.hele && <><Felt label="Fra" type="time" step={300} {...felt("fra")} /><Felt label="Til" type="time" step={300} {...felt("til")} /></>}
        </div>
        <label className="a-flueben"><input type="checkbox" checked={f.hele} onChange={(e) => { setRamt(null); setF({ ...f, hele: e.target.checked }); }} /> Hele dagen</label>
        {ramt && (
          <div className="a-advarsel" role="alert"><p><b>{ramt.length === 1 ? "Der ligger allerede 1 booking i tidsrummet." : `Der ligger allerede ${ramt.length} bookinger i tidsrummet.`}</b> {ramt.length === 1 ? "Den bliver ikke aflyst" : "De bliver ikke aflyst"}, så du skal selv flytte eller aflyse.</p>
            <ul className="a-punkter">{ramt.map((b, i) => <li key={i}>kl. {fmtTime(b.tid)}{b.navn ? `, ${b.navn}` : ""}</li>)}</ul>
            <div className="a-knapper"><button type="button" className="a-knap a-knap--fare" disabled={h.venter} onClick={() => spaer(true)}>Spær alligevel</button><button type="button" className="a-knap a-knap--let" onClick={() => setRamt(null)}>Fortryd</button></div>
          </div>
        )}
        <Besked status={h.status} />
        {!ramt && <GemKnap venter={h.venter}>Spær tidsrummet</GemKnap>}
      </form>
    </section>
  );
}
