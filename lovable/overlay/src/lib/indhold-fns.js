import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { grundDag } from "@/data/hours";

/** Åbningstider og indhold i admin. Databasen kontrollerer rettigheden til hver handling (07-indhold.sql) */
const core = () => import("./admin-core.server");
const server = () => import("./indhold.server");
const TYPER = ["medarbejder", "servicepris", "nyhed", "kampagne", "besked", "historie"];
const type = z.enum(TYPER), id = z.string().uuid(), version = z.number().int(), dato = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/** Hjemmesiden henter ændringen med det samme på denne server og inden for 15 sekunder på de andre */
const gem = async (fn, args) => { const r = await (await core()).rpc(fn, args); if (r.ok) (await server()).glemIndhold(); return r; };

export const hentIndholdListe = createServerFn({ method: "GET" }).validator(z.object({ type })).handler(async ({ data }) => {
  await (await server()).sikrIndhold();
  const r = await (await core()).rpc("adm_indhold", { p_type: data.type });
  return r.ok ? { ok: true, data: { ...r.data, type: data.type, lager: process.env.SUPABASE_URL || "" } } : r;
});
export const gemIndhold = createServerFn({ method: "POST" })
  .validator(z.object({ type, id: id.nullable(), felter: z.record(z.string().max(20), z.union([z.string().max(6000), z.null()])), version: version.nullable(), ud: z.boolean() }))
  .handler(({ data: d }) => gem("adm_indhold_gem", { p_type: d.type, p_id: d.id, p: d.felter, p_version: d.version, p_ud: d.ud }));
const En = z.object({ id, version });
export const fjernIndhold = createServerFn({ method: "POST" }).validator(En).handler(({ data: d }) => gem("adm_indhold_fjern", { p_id: d.id, p_version: d.version }));
export const sletIndhold = createServerFn({ method: "POST" }).validator(En).handler(({ data: d }) => gem("adm_indhold_slet", { p_id: d.id, p_version: d.version }));
export const flytIndhold = createServerFn({ method: "POST" }).validator(z.object({ type, ids: z.array(id).min(1).max(200) })).handler(({ data: d }) => gem("adm_indhold_raekke", { p_type: d.type, p_ids: d.ids }));

/** Højtidseffekt på hjemmesiden (kun Digital Arkitekt) */
export const gemHoejtid = createServerFn({ method: "POST" }).validator(z.object({ valg: z.enum(["fra", "auto", "jul", "nytaar", "valentin", "paaske"]), effekter: z.record(z.string().max(20), z.boolean()).optional() })).handler(({ data: d }) => gem("adm_hoejtid_saet", { p_valg: d.valg, p_effekter: d.effekter ?? null }));

const Tid = z.object({ a: z.string().max(5), l: z.string().max(5) }).nullable();
export const hentTider = createServerFn({ method: "GET" }).handler(async () => (await core()).rpc("adm_tider"));
export const gemUge = createServerFn({ method: "POST" }).validator(z.object({ uge: z.array(Tid).length(7), version, alligevel: z.boolean() }))
  .handler(({ data: d }) => gem("adm_tider_uge", { p_uge: d.uge, p_version: d.version, p_alligevel: d.alligevel }));
export const gemDage = createServerFn({ method: "POST" })
  .validator(z.object({ dage: z.array(z.object({ dato, a: z.string().max(5).nullable(), l: z.string().max(5).nullable(), da: z.string().max(100), en: z.string().max(100) })).min(1).max(62), version, alligevel: z.boolean() }))
  .handler(({ data: d }) => gem("adm_tider_dage", { p: d.dage, p_version: d.version, p_alligevel: d.alligevel }));
export const fjernDag = createServerFn({ method: "POST" }).validator(z.object({ dato, version, alligevel: z.boolean() })).handler(async ({ data: d }) => {
  await (await server()).friskeTider();
  const h = grundDag(...d.dato.split("-").map(Number)).hours;
  return gem("adm_tider_dag_fjern", { p_dato: d.dato, p_tid: h ? { a: h.opens, l: h.closes } : {}, p_version: d.version, p_alligevel: d.alligevel });
});
