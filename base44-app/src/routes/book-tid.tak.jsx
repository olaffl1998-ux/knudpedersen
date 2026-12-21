import { createFileRoute } from "@tanstack/react-router";
import Page from "@/views/book-tid/tak/page";
import { metaHead } from "@/lib/next/meta";

export const Route = createFileRoute("/book-tid/tak")({
  loader: async () => {
    const mod = await import("@/views/book-tid/tak/page");
    return { head: metaHead(mod) };
  },
  head: ({ loaderData }) => loaderData?.head ?? {},
  component: RouteComponent,
});

function RouteComponent() {
  return <Page />;
}
