import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { kan } from "@/admin/session";
import { Ingen, data, side } from "@/admin/ui";
import { systemstatus } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/_ind/system")({
  loader: async ({ context }) => (kan(context.mig, "teknik") ? data(await systemstatus()) : null),
  staleTime: 0,
  ...side,
  component: System,
});
function System() {
  const s = Route.useLoaderData();
  const router = useRouter();
  if (!s) return <Ingen />;
  const R = ({ navn, ok, tekst }) => <li><span><b>{navn}</b><small>{tekst}</small></span><span className={`a-status a-status--${ok ? "ok" : "fejl"}`}>{ok ? "Virker" : "Fejl"}</span></li>;
  return (
    <>
      <div className="a-top"><h1>Systemstatus</h1><button type="button" className="a-knap a-knap--let" onClick={() => router.invalidate()}>Kontrollér igen</button></div>
      <section className="a-kort"><ul className="a-liste">
        <R navn="Opsætning" ok={s.server} tekst="Serveren har de nøgler, den skal bruge. Nøglerne vises aldrig." />
        <R navn="Database" ok={s.database} tekst="Bookinger, henvendelser, brugere og log." />
        <R navn="Login" ok={s.login} tekst="E-mail, adgangskode og tofaktorkode." />
        <R navn="Offentlig oprettelse er lukket" ok={s.oprettelseLukket} tekst="Kun inviterede kan få en bruger." />
      </ul></section>
      <section className="a-kort"><h2>Backup og integrationer</h2><p>Lovable tager en backup af databasen hver dag og gemmer den i cirka 14 dage. Hjemmesiden kan ikke aflæse, hvornår den seneste er taget, eller om den lykkedes. Se det i Lovable under More, Database, Manage og Backups.</p><p><Link to="/admin/hjaelp" hash="backup">Sådan gendanner du en backup</Link></p><p>Der er ikke koblet andre integrationer på.</p></section>
    </>
  );
}
