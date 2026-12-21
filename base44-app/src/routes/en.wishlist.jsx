import { createFileRoute } from "@tanstack/react-router";
import Page from "@/views/en/wishlist/page";
import { metaHead } from "@/lib/next/meta";

export const Route = createFileRoute("/en/wishlist")({
  loader: async () => {
    const mod = await import("@/views/en/wishlist/page");
    return { head: metaHead(mod) };
  },
  head: ({ loaderData }) => loaderData?.head ?? {},
  component: RouteComponent,
});

function RouteComponent() {
  return <Page />;
}
