import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { FAST, grundDag } from "@/data/hours";

/** Historik, gendannelse og persondata. Databasen kontrollerer rettigheden til hver handling (08-afslutning.sql) */
const core = () => import("./admin-core.server");
const tid = (h) => (h ? { a: h.opens, l: h.closes } : null);
const dato = z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/);
const soeg = z.string().trim().min(1).max(200);

export const hentHistorik = createServerFn({ method: "GET" })
  .validator(z.object({ omraade: z.string().max(30), bruger: z.string().max(200), fra: dato, til: dato, side: z.number().int().min(1).max(10000) }).partial())
  .handler(async ({ data }) => {
    const r = await (await core()).rpc("adm_historik", { p: data });
    return r.ok ? { ok: true, data: { ...r.data, lager: process.env.SUPABASE_URL || "" } } : r;
  });
export const visGendan = createServerFn({ method: "POST" }).validator(z.object({ id: z.number().int().positive() })).handler(async ({ data }) => (await core()).rpc("adm_gendan_vis", { p_id: data.id }));
export const gendan = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.number().int().positive(), emne: z.string().max(60), omraade: z.string().max(30), felter: z.array(z.string().max(20)).max(30).nullable(), version: z.number().int(), alligevel: z.boolean() }))
  .handler(async ({ data: d }) => {
    const { glemIndhold, friskeTider } = await import("./indhold.server");
    let p_tid = null;
    if (d.omraade === "aabningstider") {
      await friskeTider();
      p_tid = d.emne === "uge" ? FAST.map(tid) : /^\d{4}-\d{2}-\d{2}$/.test(d.emne) ? tid(grundDag(...d.emne.split("-").map(Number)).hours) ?? {} : null;
    }
    const r = await (await core()).rpc("adm_gendan", { p_id: d.id, p_felter: d.felter, p_tid, p_version: d.version, p_alligevel: d.alligevel });
    if (r.ok) { glemIndhold(); (await import("./katalog.server")).glemKatalog(); }
    return r;
  });

/* ---- Persondata. Søgningen sendes altid som POST, så en e-mail aldrig står i en adresse eller en serverlog ---- */
export const soegPerson = createServerFn({ method: "POST" }).validator(z.object({ soeg })).handler(async ({ data }) => (await core()).rpc("adm_person", { p_soeg: data.soeg }));
export const sletPerson = createServerFn({ method: "POST" })
  .validator(z.object({ soeg, slet: z.boolean(), grund: z.string().max(300), antal: z.number().int().min(0) }))
  .handler(async ({ data: d }) => (await core()).rpc("adm_person_slet", { p_soeg: d.soeg, p_slet: d.slet, p_grund: d.grund, p_antal: d.antal }));
export const eksporterPerson = createServerFn({ method: "POST" }).validator(z.object({ soeg })).handler(async ({ data }) => {
  const r = await (await core()).rpc("adm_person_eksport", { p_soeg: data.soeg });
  if (!r.ok) return r;
  const { linje } = await import("@/admin/csv");
  const { tid: t } = await import("@/admin/navne");
  const felter = [["mode", "Slags"], ["created_at", "Modtaget"], ["name", "Navn"], ["email", "E-mail"], ["phone", "Telefon"], ["type", "Type"], ["purpose", "Formål eller emne"], ["brand", "Mærke"], ["subject", "Om"], ["budget", "Budget"], ["date", "Mødedato"], ["time", "Mødetid"], ["status", "Status"], ["message", "Besked"], ["note", "Intern note"], ["kilde", "Kilde"], ["ansvarlig", "Ansvarlig"], ["opdateret", "Sidst ændret"]];
  const v = (x, k) => (k === "created_at" || k === "opdateret" ? t(x[k]) : k === "mode" ? (x.mode === "Booking" ? "Booking" : "Henvendelse") : x[k]);
  const l = ["Bookinger og henvendelser", felter.map((f) => f[1]), ...r.data.raekker.map((x) => felter.map(([k]) => v(x, k))), [], "Nyhedsbrev", ["E-mail", "Tilmeldt"], ...r.data.nyhedsbrev.map((x) => [x.email, t(x.tilmeldt)]), [], "Mails", ["Sendt til", "Tid", "Slags", "Status"], ...r.data.mails.map((x) => [x.til, t(x.tid), x.type, x.status])];
  return { ok: true, csv: "\ufeff" + l.map((x) => linje(Array.isArray(x) ? x : [x])).join("\r\n") };
});
export const hentSletEfter = createServerFn({ method: "GET" }).handler(async () => (await core()).rpc("adm_slet_efter"));
export const saetSletEfter = createServerFn({ method: "POST" }).validator(z.object({ maaneder: z.number().int().nullable() })).handler(async ({ data }) => (await core()).rpc("adm_slet_efter_saet", { p_maaneder: data.maaneder }));
