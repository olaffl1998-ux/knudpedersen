import { createFileRoute } from "@tanstack/react-router";

const HOVED = { "Cache-Control": "no-store, private", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" };
/** Status på et besøg som JSON, eller som kalenderfil med ?ics=1. Kræver kundens hemmelige nøgle */
export const Route = createFileRoute("/api/besoeg/$kort")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const { kortData } = await import("@/lib/server-fns");
        const k = await kortData(params.kort).catch(() => null);
        if (!k) return new Response("null", { status: 404, headers: { ...HOVED, "Content-Type": "application/json" } });
        if (new URL(request.url).searchParams.get("ics") !== "1") return new Response(JSON.stringify(k), { headers: { ...HOVED, "Content-Type": "application/json" } });
        const { visitIcs } = await import("@/lib/calendar");
        const ics = visitIcs({ date: k.dato, time: k.tid, what: k.produkt, confirmed: k.status === "Bekræftet", en: k.en, minutes: k.varighed, id: params.kort.slice(0, 16) });
        return new Response(ics, { headers: { ...HOVED, "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="knud-pedersen.ics"' } });
      },
    },
  },
});
