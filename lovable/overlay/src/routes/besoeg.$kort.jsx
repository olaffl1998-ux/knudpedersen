import { createFileRoute } from "@tanstack/react-router";
import VisitCard, { kortSide } from "@/components/VisitCard";
import { hentKort } from "@/lib/server-fns";

export const Route = createFileRoute("/besoeg/$kort")({
  loader: ({ params }) => hentKort({ data: { kort: params.kort } }),
  staleTime: 0,
  ...kortSide(false),
  component: function Side() { return <VisitCard k={Route.useLoaderData()} kort={Route.useParams().kort} en={false} />; },
});
