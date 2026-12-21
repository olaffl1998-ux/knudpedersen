import { createFileRoute } from "@tanstack/react-router";
import Page from "@/views/en/book/page";
import { metaHead } from "@/lib/next/meta";

export const Route = createFileRoute("/en/book/")({
  loader: async () => {
    const mod = await import("@/views/en/book/page");
    return { head: metaHead(mod) };
  },
  head: ({ loaderData }) => loaderData?.head ?? {},
  component: RouteComponent,
});

function RouteComponent() {
  return <Page />;
}
