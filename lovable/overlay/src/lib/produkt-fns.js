import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/** Produkter i admin. Databasen kontrollerer rettigheden til hvert felt og hver handling (kp.produkt_gem) */
const core = () => import("./admin-core.server");
const lager = () => process.env.SUPABASE_URL || "";

const Filtre = z.object({ q: z.string().max(100), kategori: z.string().max(20), maerke: z.string().max(60), status: z.string().max(30), synlighed: z.string().max(30), mangler: z.string().max(20), sorter: z.string().max(20), side: z.number().int().min(1).max(1000) }).partial();
const rens = (d) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, String(v)]));

export const hentProdukter = createServerFn({ method: "GET" }).validator(Filtre).handler(async ({ data }) => {
  const c = await core(), p = { p: rens(data) };
  let r = await c.rpc("adm_produkter", p);
  // Tom database: varerne flyttes hertil nu
  if (r.ok && !r.data.alle) { await (await import("./katalog.server")).sikrFlyttet(); r = await c.rpc("adm_produkter", p); }
  return r.ok ? { ok: true, data: { ...r.data, lager: lager() } } : r;
});
export const hentProdukt = createServerFn({ method: "GET" }).validator(z.object({ nr: z.number().int().positive() })).handler(async ({ data }) => {
  const r = await (await core()).rpc("adm_produkt", { p_nr: data.nr });
  return r.ok && r.data ? { ok: true, data: { ...r.data, lager: lager() } } : r;
});

const LAES = ["adm_produkt_dublet", "adm_produkt_priser"];
const TILLADT = [...LAES, "adm_produkt_gem", "adm_produkt_kopier", "adm_produkter_flere", "adm_priser_flere", "adm_produkt_slet", "adm_fokus", "adm_produkter_import"];
export const produktKald = createServerFn({ method: "POST" })
  .validator(z.object({ fn: z.enum(TILLADT), args: z.record(z.string().max(30), z.unknown()).default({}) }).refine((d) => JSON.stringify(d.args).length < 1_500_000, "For stor"))
  .handler(async ({ data }) => {
    const r = await (await core()).rpc(data.fn, data.args);
    // Hjemmesiden henter ændringen med det samme på denne server og inden for 15 sekunder på de andre
    if (r.ok && !LAES.includes(data.fn)) (await import("./katalog.server")).glemKatalog();
    return r;
  });

export const eksporterProdukter = createServerFn({ method: "POST" }).validator(Filtre).handler(async ({ data }) => {
  const r = await (await core()).rpc("adm_produkter_eksport", { p: rens(data) });
  if (!r.ok) return r;
  const { tilCsv } = await import("@/admin/csv");
  return { ok: true, antal: r.data.length, csv: tilCsv(r.data) };
});
