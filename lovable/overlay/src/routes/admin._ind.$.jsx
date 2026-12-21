import { Link, createFileRoute } from "@tanstack/react-router";
import { side } from "@/admin/ui";

export const Route = createFileRoute("/admin/_ind/$")({ ...side, component: () => <div className="a-kort a-tom"><h1>Siden findes ikke</h1><p>Adressen passer ikke til en side i admin.</p><Link to="/admin" className="a-knap a-knap--let">Til forsiden</Link></div> });
