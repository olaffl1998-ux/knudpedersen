import { createFileRoute } from "@tanstack/react-router";
import Indbakke from "@/admin/Indbakke";
import { data, side } from "@/admin/ui";
import { hentHenvendelser } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/_ind/henvendelser")({
  loader: async () => data(await hentHenvendelser()) ?? [],
  staleTime: 0,
  ...side,
  component: function Side() { return <Indbakke mig={Route.useRouteContext().mig} raekker={Route.useLoaderData()} />; },
});
