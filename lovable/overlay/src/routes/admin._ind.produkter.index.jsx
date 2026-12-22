import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { antal, tid } from "@/admin/navne";
import { kan } from "@/admin/session";
import { Besked, GemKnap, Ingen, data, side, useHandling } from "@/admin/ui";
import { hentProdukter, produktGennemgaaet } from "@/lib/admin-fns";

/** Listerne bag produktkortene på forsiden */
export const Route = createFileRoute("/admin/_ind/produkter/")({
  validateSearch: (s) => ({ vis: s.vis === "gennemgang" ? "gennemgang" : "mangler" }),
  loaderDeps: ({ search }) => ({ vis: search.vis }),
  loader: async ({ context, deps }) => (kan(context.mig, "produkter") ? data(await hentProdukter({ data: deps })) : null),
  staleTime: 0,
  ...side,
  component: function Side() { const { vis } = Route.useSearch(); return <Produkter key={vis} vis={vis} />; },
});

function Produkter({ vis }) {
  const { mig } = Route.useRouteContext();
  const liste = Route.useLoaderData();
  const [flere, setFlere] = useState(50);
  if (!liste) return <Ingen />;
  const g = vis === "gennemgang";
  const maa = g && kan(mig, "produkter", "rediger");
  const hvad = kan(mig, "priser") ? "billede eller pris" : "billede";
  return (
    <>
      <h1>{g ? "Ikke gennemgået i 90 dage" : `Produkter uden ${hvad}`}</h1>
      <p>{antal(liste.length, "produkt", "produkter")}. {maa ? "Se produktet efter på hjemmesiden, og marker det, når oplysningerne passer." : ""} Rolex er ikke med, fordi det indhold er låst.</p>
      {liste.length === 0 ? <p className="a-kort a-tom">Du er helt ajour.</p> : (
        <ul className="a-raekker a-produkter">{liste.slice(0, flere).map((p) => <Raekke key={p.id} p={p} g={g} maa={maa} />)}</ul>
      )}
      {liste.length > flere && <button type="button" className="a-knap a-knap--let" onClick={() => setFlere(flere + 100)}>Vis flere</button>}
    </>
  );
}
function Raekke({ p, g, maa }) {
  const router = useRouter();
  const h = useHandling();
  return (
    <li><div>
      <span><a href={p.link} target="_blank" rel="noreferrer"><b>{p.navn}</b><span className="sr-only"> (åbner hjemmesiden i en ny fane)</span></a><small>{[p.maerke, p.ref].filter(Boolean).join(" · ")}</small></span>
      <span>{g ? (p.gennemgaaet ? `Sidst gennemgået ${tid(p.gennemgaaet)}` : "Aldrig gennemgået") : `Mangler ${p.mangler.join(" og ")}`}</span>
      {maa && <span className="a-produkter__knap"><GemKnap type="button" className="a-knap a-knap--let" venter={h.venter} aria-label={`Gennemgået: ${p.navn} ${p.ref}`} onClick={() => h.koer(() => produktGennemgaaet({ data: { id: p.id } }), { efter: () => router.invalidate() })}>Gennemgået</GemKnap><Besked status={h.status} /></span>}
    </div></li>
  );
}
