import { createFileRoute } from "@tanstack/react-router";
import Indbakke from "@/admin/Indbakke";
import { data, side } from "@/admin/ui";
import { hentHenvendelser } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/_ind/bookinger")({
  // ?vis=idag og ?vis=uge kommer fra kortene på forsiden, og ?id= åbner en enkelt booking
  validateSearch: (s) => ({ ...(s.vis === "idag" || s.vis === "uge" ? { vis: s.vis } : {}), ...(typeof s.id === "string" ? { id: s.id } : {}) }),
  loaderDeps: ({ search }) => ({ vis: search.vis }),
  loader: async ({ deps }) => data(await hentHenvendelser({ data: { type: "Booking", periode: deps.vis } })) ?? [],
  staleTime: 0,
  ...side,
  component: function Side() { const { vis, id } = Route.useSearch(); return <Indbakke key={vis ?? "alle"} type="Booking" periode={vis} aabn={id} mig={Route.useRouteContext().mig} raekker={Route.useLoaderData()} />; },
});
