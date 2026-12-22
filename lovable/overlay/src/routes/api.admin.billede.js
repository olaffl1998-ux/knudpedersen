import { createFileRoute } from "@tanstack/react-router";

const HOVED = { "Cache-Control": "no-store, private", "X-Robots-Tag": "noindex, nofollow", "Content-Type": "application/json" };
const svar = (status, o) => new Response(JSON.stringify(o), { status, headers: HOVED });
const MAKS = 15 * 1024 * 1024;
/** Filens rigtige type ud fra de første tegn. Navn og angivet type kan være forkerte */
function filtype(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ["jpg", "image/jpeg"];
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return ["png", "image/png"];
  if (String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return ["webp", "image/webp"];
  return null;
}

/** Modtager ét billede og gemmer det med brugerens eget login. Lageret kontrollerer selv, om brugeren må */
export const Route = createFileRoute("/api/admin/billede")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const fra = request.headers.get("origin");
        if (!fra || new URL(fra).host !== (request.headers.get("host") || new URL(request.url).host)) return svar(403, { fejl: "Afvist" });
        if (Number(request.headers.get("content-length") || 0) > 4 * MAKS) return svar(413, { fejl: "Billedet fylder for meget." });
        const c = await import("@/lib/admin-core.server");
        const t = await c.token();
        if (!t) return svar(401, { fejl: "Du er logget ud. Log ind igen i et nyt vindue, og prøv så igen." });
        const m = await c.mig();
        if (!m.adgang || !m.rettigheder.includes("billeder.opret")) return svar(403, { fejl: "Du har ikke adgang til at tilføje billeder." });
        const f = await request.formData().catch(() => null);
        const bredde = Number(f?.get("bredde"));
        if (!f || !Number.isInteger(bredde) || bredde < 50 || bredde > 20000) return svar(400, { fejl: "Billedet kunne ikke læses." });
        const id = crypto.randomUUID(), filer = [];
        for (const n of ["original", "s", "m", "z"]) {
          const x = f.get(n);
          if (!x && n === "z") continue;
          if (!x || typeof x === "string" || x.size > MAKS) return svar(400, { fejl: x?.size > MAKS ? "Billedet må højst fylde 15 MB." : "Billedet kunne ikke læses." });
          const b = new Uint8Array(await x.arrayBuffer()), type = filtype(b);
          if (!type || (n !== "original" && type[0] === "png")) return svar(400, { fejl: "Filen skal være JPG, PNG eller WebP." });
          filer.push({ n, b, type });
        }
        const ext = filer.find((x) => x.n === "m").type[0];
        if (filer.some((x) => x.n !== "original" && x.type[0] !== ext)) return svar(400, { fejl: "Billedet kunne ikke læses." });
        // Originalen først: den lille udgave må aldrig stå alene
        for (const { n, b, type } of filer) {
          const sti = n === "original" ? `originaler/${id}.${type[0]}` : `produkter/lager/${id}_${n}_${bredde}.${ext}`;
          const send = () => c.lager(sti, b, type[1], t).catch(() => ({ ok: false, status: 0 }));
          let r = await send();
          // Et kort udfald hos lageret må ikke koste brugeren billedet: prøv op til to gange mere. 409 betyder, at filen nåede frem første gang
          for (let i = 1; i <= 2 && !r.ok && (r.status === 0 || r.status >= 500); i++) {
            await new Promise((k) => setTimeout(k, 400 * i));
            r = await send();
            if (r.status === 409 || (r.status === 400 && /Duplicate|already exists/i.test(await r.text().catch(() => "")))) r = { ok: true };
          }
          if (!r.ok) { await c.noterFejl("admin: billede", r.status); return svar(502, { fejl: r.status === 403 || r.status === 400 ? "Lageret afviste billedet. Tal med Digital Arkitekt." : "Billedet kunne ikke gemmes. Prøv igen." }); }
        }
        return svar(200, { src: `lager/${id}_m_${bredde}.${ext}` });
      },
    },
  },
});
