import { createFileRoute } from "@tanstack/react-router";

/** Ledige mødetider til kalenderen på /book-tid (3 måneder) og Rolex-bookingen (6 måneder). Indeholder kun datoer og klokkeslæt */
export const Route = createFileRoute("/api/ledige")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { ledige } = await import("@/lib/server-fns");
        const d = await ledige(new URL(request.url).searchParams.get("m") === "6" ? 6 : 3).catch(() => null);
        return new Response(JSON.stringify(d), { status: d ? 200 : 503, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } });
      },
    },
  },
});
