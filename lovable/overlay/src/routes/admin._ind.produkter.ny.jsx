import { Link, createFileRoute } from "@tanstack/react-router";
import { kan } from "@/admin/session";
import { Ingen, side } from "@/admin/ui";

export const Route = createFileRoute("/admin/_ind/produkter/ny")({ ...side, component: function Side() {
  const { mig } = Route.useRouteContext();
  if (!kan(mig, "produkter", "opret")) return <Ingen />;
  return <div className="a-kort a-tom"><h1>Tilføj produkt</h1><p>Siden er ikke bygget endnu. Den kommer i et af de næste trin.</p><Link to="/admin" className="a-knap a-knap--let">Til forsiden</Link></div>;
} });
