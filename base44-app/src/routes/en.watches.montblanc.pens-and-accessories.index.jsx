import { createFileRoute } from "@tanstack/react-router";
import Page from "@/views/en/watches/montblanc/pens-and-accessories/page";
import { metaHead } from "@/lib/next/meta";

export const Route = createFileRoute("/en/watches/montblanc/pens-and-accessories/")({
  loader: async () => {
    const mod = await import("@/views/en/watches/montblanc/pens-and-accessories/page");
    return { head: metaHead(mod) };
  },
  head: ({ loaderData }) => loaderData?.head ?? {},
  component: RouteComponent,
});

function RouteComponent() {
  return <Page />;
}
