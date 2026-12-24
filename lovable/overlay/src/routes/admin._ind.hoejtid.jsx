import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { kan } from "@/admin/session";
import { visDato } from "@/admin/navne";
import { Besked, GemKnap, Ingen, data, side, useHandling } from "@/admin/ui";
import { adminKald } from "@/lib/admin-fns";
import { gemHoejtid } from "@/lib/indhold-fns";
import { Laerred } from "@/hoejtid/Hoejtid";
import { effekt, periode } from "@/hoejtid/kalender";

/** Højtidseffekter på hjemmesiden. Kun Digital Arkitekt, og databasen kontrollerer det igen (10-hoejtid.sql) */
export const Route = createFileRoute("/admin/_ind/hoejtid")({
  loader: async ({ context }) => (kan(context.mig, "teknik") ? data(await adminKald({ data: { fn: "adm_hoejtid" } })) : null),
  staleTime: 0,
  ...side,
  component: Hoejtid,
});
const VALG = [
  ["fra", "Slukket", "Ingen effekt."],
  ["auto", "Følg kalenderen", "Effekterne tænder og slukker selv på datoerne nedenfor."],
  ["jul", "Jul", "Sne, der falder, og et lag sne på knapper og sidefod."],
  ["nytaar", "Nytår", "Fyrværkeri og konfetti i guld."],
  ["valentin", "Valentinsdag", "Små hjerter, der stiger op."],
  ["paaske", "Påske", "Forårsblade og påskeæg, og græs på sidefoden."],
];
const navn = (v) => VALG.find((x) => x[0] === v)[1];

function Hoejtid() {
  const d = Route.useLoaderData();
  const router = useRouter();
  const [valg, setValg] = useState(d?.valg ?? "fra");
  const h = useHandling();
  if (!d) return <Ingen />;
  const nu = effekt(d.valg), vises = effekt(valg);
  return (
    <>
      <div className="a-top"><h1>Højtidseffekter</h1><span className={`a-status a-status--${nu ? "ok" : "x"}`}>{nu ? `${navn(nu)} vises nu` : "Ingen effekt vises nu"}</span></div>
      <form className="a-kort" method="post" onSubmit={(e) => { e.preventDefault(); h.koer(() => gemHoejtid({ data: { valg } }), { ok: "Gemt. Hjemmesiden skifter inden for et halvt minut", efter: () => router.invalidate({ sync: true }) }); }}>
        <fieldset className="a-effekter">
          <legend>Vælg effekt</legend>
          {VALG.map(([v, t, tekst]) => { const p = v !== "fra" && v !== "auto" && periode(v); return (
            <label key={v} className="a-effekt"><input type="radio" name="effekt" value={v} checked={valg === v} onChange={() => setValg(v)} /><span><b>{t}</b><small>{tekst}</small>{p && <small>I kalenderen: {visDato(p[0])} til {visDato(p[1])}</small>}</span></label>
          ); })}
        </fieldset>
        <div className="a-effektvis" role="img" aria-label={vises ? `Eksempel på effekten ${navn(vises)}` : "Ingen effekt"}>
          <span>{vises ? navn(vises) : valg === "auto" ? "Ingen højtid lige nu" : "Slukket"}</span>
          {vises && <Laerred key={vises} type={vises} />}
        </div>
        <Besked status={h.status} />
        <GemKnap venter={h.venter}>Gem</GemKnap>
      </form>
      <section className="a-kort">
        <h2>Godt at vide</h2>
        <ul className="a-punkter">
          <li>Et valg som Jul bliver ved, indtil du vælger noget andet, også efter højtiden.</li>
          <li>Rolex-siderne og Rolex-billederne har aldrig effekter.</li>
          <li>Besøgende kan stoppe effekten på knappen nederst til venstre. Har de slået bevægelse fra på deres enhed, vises den ikke.</li>
        </ul>
      </section>
    </>
  );
}
