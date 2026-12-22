import { createFileRoute } from "@tanstack/react-router";
import { kan } from "@/admin/session";
import { Ingen, data, side } from "@/admin/ui";
import { hentStatistik } from "@/lib/booking-fns";

export const Route = createFileRoute("/admin/_ind/statistik")({
  loader: async ({ context }) => (kan(context.mig, "statistik") ? data(await hentStatistik()) : null),
  staleTime: 0,
  ...side,
  component: Statistik,
});
const maaned = (m) => { const t = new Intl.DateTimeFormat("da-DK", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m}-15T12:00:00Z`)); return t[0].toUpperCase() + t.slice(1); };

/** Kun antal. Aldrig navne, kontaktoplysninger eller enkelte bookinger */
function Statistik() {
  const d = Route.useLoaderData();
  if (!d) return <Ingen />;
  const Antal = ({ titel, liste, hvad = "Bookinger" }) => <section className="a-kort"><h2>{titel}</h2><p className="a-graa">{hvad} modtaget de seneste 90 dage.</p>{liste.length ? <ul className="a-liste">{liste.map((x) => <li key={x.navn}><span>{x.navn === "Personale" ? "Oprettet af personalet" : x.navn}</span><b>{x.antal}</b></li>)}</ul> : <p>Der er ingen endnu.</p>}</section>;
  return (
    <>
      <h1>Statistik</h1>
      <p>Tallene er anonyme og viser kun antal.</p>
      <section className="a-kort"><h2>Måned for måned</h2>
        <div className="a-tabel"><table><thead><tr><th scope="col">Måned</th><th scope="col">Bookinger</th><th scope="col">Gennemført</th><th scope="col">Aflyst</th><th scope="col">Udeblevet</th><th scope="col">Henvendelser</th></tr></thead>
          <tbody>{d.maaneder.map((m) => <tr key={m.maaned}><th scope="row">{maaned(m.maaned)}</th><td>{m.modtaget}</td><td>{m.gennemfoert}</td><td>{m.aflyst}</td><td>{m.udeblevet}</td><td>{m.henvendelser}</td></tr>)}</tbody></table></div>
        <p className="a-graa">Bookinger og henvendelser tælles i den måned, de kom ind. Gennemført, aflyst og udeblevet tælles i mødets måned.</p>
      </section>
      <Antal titel="Hvor kommer bookingerne fra?" liste={d.kilder} />
      <Antal titel="Hvad drejer bookingerne sig om?" liste={d.formaal} />
      <Antal titel="Hvad skriver kunderne om?" liste={d.typer} hvad="Henvendelser" />
    </>
  );
}
