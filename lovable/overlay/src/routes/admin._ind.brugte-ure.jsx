import { Link, createFileRoute } from "@tanstack/react-router";
import { farve } from "@/admin/Henvendelse";
import { antal, tid } from "@/admin/navne";
import { Ingen, data, side } from "@/admin/ui";
import { hentBrugteUre } from "@/lib/booking-fns";

const MAA = ["ceo", "digital_arkitekt", "butikschef"];
const BUDGET = ["Under 25.000 kr.", "25.000–50.000 kr.", "50.000–100.000 kr.", "100.000–200.000 kr.", "Over 200.000 kr."];
export const Route = createFileRoute("/admin/_ind/brugte-ure")({
  loader: async ({ context }) => (MAA.includes(context.mig.rolle) ? data(await hentBrugteUre()) : null),
  staleTime: 0,
  ...side,
  component: BrugteUre,
});

/** Kundernes ønsker samlet efter mærke og derefter budget, så de rigtige kan kontaktes, når et ur kommer ind */
function BrugteUre() {
  const d = Route.useLoaderData();
  if (!d) return <Ingen />;
  const plads = (b) => (BUDGET.indexOf(b) < 0 ? 9 : BUDGET.indexOf(b));
  const maerker = [...new Set(d.map((x) => x.maerke))].sort((a, b) => (a === "Alle mærker") - (b === "Alle mærker") || a.localeCompare(b, "da"));
  return (
    <>
      <div className="a-top"><h1>Ønsker om brugte ure</h1><Link to="/admin/henvendelser" className="a-knap a-knap--let">Til henvendelser</Link></div>
      <p>Kontakt kunderne her, når et passende ur kommer ind. Lukkede ønsker vises ikke.</p>
      {maerker.length === 0 && <p className="a-kort a-tom">Der er ingen ønsker lige nu.</p>}
      {maerker.map((m) => { const l = d.filter((x) => x.maerke === m); return (
        <section key={m} className="a-kort"><h2>{m}</h2><p className="a-graa">{antal(l.length, "ønske", "ønsker")}.</p>
          {[...new Set(l.map((x) => x.budget))].sort((a, b) => plads(a) - plads(b)).map((b) => (
            <div key={b} className="a-budget"><h3>{b}</h3><ul className="a-liste">{l.filter((x) => x.budget === b).map((x) => (
              <li key={x.id}><span className="a-bryd"><Link to="/admin/henvendelser" search={{ id: x.id }}><b>{x.navn}</b></Link><small>{x.model || "Ingen bestemt model"} · {tid(x.modtaget)}</small></span><span className={`a-status a-status--${farve(x.status)}`}>{x.status}</span></li>
            ))}</ul></div>
          ))}
        </section>
      ); })}
    </>
  );
}
