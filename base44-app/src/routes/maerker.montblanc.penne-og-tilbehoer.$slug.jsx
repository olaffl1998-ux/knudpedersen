import { createFileRoute, notFound } from "@tanstack/react-router";
import Page from "@/views/maerker/montblanc/penne-og-tilbehoer/slug/page";
import { metaHead } from "@/lib/next/meta";

export const Route = createFileRoute("/maerker/montblanc/penne-og-tilbehoer/$slug")({
  loader: async ({ params }) => {
    const mod = await import("@/views/maerker/montblanc/penne-og-tilbehoer/slug/page");
    if (mod.generateMetadata && !Object.keys(mod.generateMetadata({ params }) || {}).length) throw notFound();
    return { head: metaHead(mod, params) };
  },
  head: ({ loaderData }) => loaderData?.head ?? {},
  component: RouteComponent,
});

function RouteComponent() {
  const params = Route.useParams();
  return <Page params={params} />;
}
