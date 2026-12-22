import { createFileRoute, notFound } from "@tanstack/react-router";
import Page from "@/views/en/watches/montblanc/pens-and-accessories/slug/page";
import { metaHead } from "@/lib/next/meta";
import { hentFrisk } from "@/lib/frisk";

/** Findes siden? Ukendte sider har ingen titel */
const findes = (mod, params) => !mod.generateMetadata || Object.keys(mod.generateMetadata({ params }) || {}).length > 0;

export const Route = createFileRoute("/en/watches/montblanc/pens-and-accessories/$slug")({
  // Kun på serveren: en helt ny vare må ikke være "ikke fundet", fordi serveren stadig husker den forrige liste
  beforeLoad: async ({ params, context }) => { if (context.gammel && !findes(await import("@/views/en/watches/montblanc/pens-and-accessories/slug/page"), params)) await hentFrisk(); },
  loader: async ({ params }) => {
    const mod = await import("@/views/en/watches/montblanc/pens-and-accessories/slug/page");
    if (!findes(mod, params)) throw notFound();
    return { head: metaHead(mod, params) };
  },
  head: ({ loaderData }) => loaderData?.head ?? {},
  component: RouteComponent,
});

function RouteComponent() {
  const params = Route.useParams();
  return <Page params={params} />;
}
