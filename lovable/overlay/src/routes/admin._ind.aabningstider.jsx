import { createFileRoute } from "@tanstack/react-router";
import { kan } from "@/admin/session";
import { Ingen, side } from "@/admin/ui";
import { CONFIRMED_BY_STORE, WEEKLY, WEEKLY_GROUPS, fmtDate, fmtTime, upcomingSpecial } from "@/data/hours";

export const Route = createFileRoute("/admin/_ind/aabningstider")({ ...side, component: Aabningstider });
const tider = (h) => (h ? `${fmtTime(h.opens)}–${fmtTime(h.closes)}` : "Lukket");

function Aabningstider() {
  const { mig } = Route.useRouteContext();
  if (!kan(mig, "aabningstider")) return <Ingen />;
  return (
    <>
      <h1>Åbningstider</h1>
      <p className="a-besked">Her kan du se de åbningstider, hjemmesiden viser. De kan først rettes her, når det trin er bygget.{!CONFIRMED_BY_STORE && " Butikken mangler stadig at bekræfte dem."}</p>
      <section className="a-kort"><h2>Faste åbningstider</h2><ul className="a-liste">
        {WEEKLY_GROUPS.map((g) => <li key={g.da}><b>{g.da}</b><span>{tider(WEEKLY[g.days[0]])}</span></li>)}<li><b>Søndag</b><span>{tider(WEEKLY[0])}</span></li>
      </ul></section>
      <section className="a-kort"><h2>De næste 45 dage</h2><ul className="a-liste" suppressHydrationWarning>
        {upcomingSpecial(45).map((d) => <li key={d.date}><span><b>{fmtDate(d.date)}</b><small>{d.special.da}</small></span><span>{d.ask ? "Ikke bekræftet af butikken" : tider(d.hours)}</span></li>)}
      </ul></section>
    </>
  );
}
