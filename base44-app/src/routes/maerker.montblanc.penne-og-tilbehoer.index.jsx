import { createFileRoute } from "@tanstack/react-router";
import Page from "@/views/maerker/montblanc/penne-og-tilbehoer/page";
import { metaHead } from "@/lib/next/meta";

export const Route = createFileRoute("/maerker/montblanc/penne-og-tilbehoer/")({
  loader: async () => {
    const mod = await import("@/views/maerker/montblanc/penne-og-tilbehoer/page");
    return { head: metaHead(mod) };
  },
  head: ({ loaderData }) => loaderData?.head ?? {},
  component: RouteComponent,
});

function RouteComponent() {
  return <Page />;
}
