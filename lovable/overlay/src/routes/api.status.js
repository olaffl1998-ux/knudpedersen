import { createFileRoute } from "@tanstack/react-router";

/**
 * Midlertidig driftskontrol under opbygningen af admin: svarer kun ja/nej på, om databasen og loginet kan nås fra serveren.
 * Viser aldrig adresser, nøgler eller data. Fjernes, når admin er i drift.
 */
export const Route = createFileRoute("/api/status")({
  server: {
    handlers: {
      GET: async () => {
        const env = globalThis.process?.env ?? {};
        const url = (env.SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
        const key = env.SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "";
        const out = { url: !!url, key: !!key, service: !!env.SUPABASE_SERVICE_ROLE_KEY };
        if (url && key) {
          try {
            const s = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
            const j = await s.json();
            out.login = s.ok;
            out.oprettelseLukket = !!j.disable_signup;
            out.epost = !!j.external?.email;
            out.epostUdenBekraeftelse = !!j.mailer_autoconfirm;
          } catch { out.login = false; }
          try {
            const r = await fetch(`${url}/rest/v1/nyheder?select=id&limit=1`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
            out.database = r.ok;
          } catch { out.database = false; }
        }
        return new Response(JSON.stringify(out), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
      },
    },
  },
});
