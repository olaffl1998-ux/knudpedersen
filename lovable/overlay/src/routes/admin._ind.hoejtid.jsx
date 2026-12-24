import { useEffect, useRef, useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { kan } from "@/admin/session";
import { visDato } from "@/admin/navne";
import { visUgemt } from "@/admin/Forhaandsvisning";
import { Besked, GemKnap, Ingen, data, side, useHandling } from "@/admin/ui";
import { adminKald } from "@/lib/admin-fns";
import { gemHoejtid } from "@/lib/indhold-fns";
import { TIL_TEMA, effekt, effekter, periode } from "@/lib/hoejtid";
import { EFFEKTNAVN } from "@/admin/aendring";

/** Højtidseffekter på hjemmesiden. Kun Digital Arkitekt, og databasen kontrollerer det igen (10-hoejtid.sql og 11-hoejtid-effekter.sql) */
export const Route = createFileRoute("/admin/_ind/hoejtid")({
  loader: async ({ context }) => (kan(context.mig, "teknik") ? data(await adminKald({ data: { fn: "adm_hoejtid" } })) : null),
  staleTime: 0,
  ...side,
  component: Hoejtid,
});
const VALG = [
  ["fra", "Slukket", "Ingen effekt."],
  ["auto", "Følg kalenderen", "Temaerne tænder og slukker selv på datoerne nedenfor."],
  ["jul", "Jul", "Sne, der daler stille ned over siden."],
  ["nytaar", "Nytår", "Guldkonfetti og en nytårshilsen på forsiden."],
  ["valentin", "Valentinsdag", "Små hjerter, der stiger op."],
  ["paaske", "Påske", "Kronblade, der daler, og græs med påskeæg på sidefoden."],
];
const TEKST = {
  lag: "Et tyndt lag bygges op på kort, I fokus og sidefod.",
  fej: "Sneen fejes af med musen eller fingeren og vokser igen.",
  frost: "Rim på billedet i I fokus, som kan tørres væk. Forsvinder selv efter 6 sekunder, og når man ruller videre.",
  lys: "En svag glød bag skjoldet, når der rulles meget langsomt.",
  guldstoev: "Et svagt drys efter musen på forsiden. Ikke på mobil.",
  fyrvaerkeri: "I baggrunden og ved tryk på nytårshilsenen.",
  nedtaelling: "Tæller ned til midnat, hvor guldet spreder sig fra skjoldet.",
  grene: "Vokser frem i hjørnerne på forsiden, mens man ruller.",
  aeg: "Tre små æg på forsiden, Om os og Ure. En hilsen til den, der finder dem.",
};
const navn = (v) => VALG.find((x) => x[0] === v)[1];

function Hoejtid() {
  const d = Route.useLoaderData();
  const router = useRouter();
  const [valg, setValg] = useState(d?.valg ?? "fra");
  const [e, setE] = useState(() => effekter(d?.effekter));
  const [tema, setTema] = useState(() => effekt(d?.valg) ?? "jul");
  const h = useHandling();
  if (!d) return <Ingen />;
  const nu = effekt(d.valg);
  const vaelg = (v) => { setValg(v); if (TIL_TEMA[v]) setTema(v); };
  return (
    <>
      <div className="a-top"><h1>Højtidseffekter</h1><span className={`a-status a-status--${nu ? "ok" : "x"}`}>{nu ? `${navn(nu)} vises nu` : "Ingen effekt vises nu"}</span></div>
      <form method="post" onSubmit={(ev) => { ev.preventDefault(); h.koer(() => gemHoejtid({ data: { valg, effekter: e } }), { ok: "Gemt. Hjemmesiden skifter inden for et halvt minut", efter: () => router.invalidate({ sync: true }) }); }}>
        <section className="a-kort">
          <fieldset className="a-effekter">
            <legend>Vælg tema</legend>
            {VALG.map(([v, t, tekst]) => { const p = v !== "fra" && v !== "auto" && periode(v); return (
              <label key={v} className="a-effekt"><input type="radio" name="effekt" value={v} checked={valg === v} onChange={() => vaelg(v)} /><span><b>{t}</b><small>{tekst}</small>{p && <small>I kalenderen: {visDato(p[0])} til {visDato(p[1])}</small>}</span></label>
            ); })}
          </fieldset>
        </section>
        <section className="a-kort">
          <h2>Effekter i hvert tema</h2>
          <div className="a-temaer">
            {Object.entries(TIL_TEMA).filter(([, l]) => l.length).map(([t, l]) => (
              <fieldset key={t} className="a-tema">
                <legend>{navn(t)}</legend>
                {l.map((k) => { const laast = k === "fej" && !e.lag; return (
                  <label key={k} className="a-tjek"><input type="checkbox" name={k} checked={e[k] && !laast} disabled={laast} onChange={(ev) => { setE({ ...e, [k]: ev.target.checked }); setTema(t); }} /><span>{EFFEKTNAVN[k]}<small>{TEKST[k]}</small></span></label>
                ); })}
              </fieldset>
            ))}
          </div>
        </section>
        <Besked status={h.status} />
        <p><GemKnap venter={h.venter}>Gem</GemKnap></p>
      </form>
      <Proeve tema={tema} setTema={setTema} e={e} />
      <section className="a-kort">
        <h2>Godt at vide</h2>
        <ul className="a-punkter">
          <li>Et tema som Jul bliver ved, indtil du vælger noget andet, også efter højtiden.</li>
          <li>Der er aldrig effekter på Rolex-siderne, på Rolex-billeder, i booking eller i admin.</li>
          <li>Besøgende kan slå effekterne fra på knappen nederst til venstre. Har de slået bevægelse fra på deres enhed, ser de en stille udgave.</li>
        </ul>
      </section>
    </>
  );
}

/** Forsiden med effekterne, også når valgene ikke er gemt. Bruger samme forhåndsvisning som resten af admin (admin_.vis.jsx) */
function Proeve({ tema, setTema, e }) {
  const [mobil, setMobil] = useState(false), [en, setEn] = useState(false), [nr, setNr] = useState(0);
  const boks = useRef(null), ramme = useRef(null), [b, setB] = useState(0);
  const noegle = `${tema}${JSON.stringify(e)}${en}${nr}`;
  const [klar, setKlar] = useState("");
  useEffect(() => { visUgemt({ hoejtid: tema, effekter: e }); setKlar(noegle); }, [noegle]);
  useEffect(() => { const o = new ResizeObserver(([x]) => setB(x.contentRect.width)); o.observe(boks.current); return () => o.disconnect(); }, []);
  // Computerudgaven vises i fuld bredde og gøres mindre, så den passer i feltet
  const w = mobil ? 375 : 1280, hoej = mobil ? 700 : 800, skala = b ? Math.min(1, b / w) : 1;
  return (
    <section className="a-kort">
      <div className="a-top"><h2>Forhåndsvisning af forsiden</h2><button type="button" className="a-knap a-knap--let" onClick={() => setNr(nr + 1)}>Start forfra</button></div>
      <div className="a-filtre a-proevevalg">
        {VALG.filter(([v]) => TIL_TEMA[v]).map(([v, t]) => <button key={v} type="button" aria-pressed={tema === v} onClick={() => setTema(v)}>{t}</button>)}
      </div>
      <div className="a-filtre a-proevevalg">
        <button type="button" aria-pressed={!mobil} onClick={() => setMobil(false)}>Computer</button><button type="button" aria-pressed={mobil} onClick={() => setMobil(true)}>Mobil</button>
        <button type="button" aria-pressed={!en} onClick={() => setEn(false)}>Dansk</button><button type="button" aria-pressed={en} onClick={() => setEn(true)}>Engelsk</button>
        {tema === "nytaar" && e.nedtaelling && <button type="button" onClick={() => ramme.current?.contentWindow.dispatchEvent(new Event("kp-afspil-midnat"))}>Afspil midnat</button>}
      </div>
      <div ref={boks} className="a-proeve" style={{ height: hoej * skala }}>
        {klar === noegle && <iframe ref={ramme} key={noegle} title="Forsiden med effekterne" src={`/admin/vis${en ? "?en=1" : ""}`} style={{ width: w, height: hoej, transform: `scale(${skala})`, marginLeft: Math.max(0, (b - w * skala) / 2) }} />}
      </div>
      <p className="a-graa">Du kan rulle, feje og tørre i forhåndsvisningen. Intet gemmes, før du trykker Gem.</p>
    </section>
  );
}
