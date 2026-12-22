import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { dayInfo, openDays, toMin } from "@/data/hours";

/** Serverfunktioner til bookinger i admin. Databasen kontrollerer altid rettigheden igen. Søgeord sendes i selve kaldet og står aldrig i adressen */
const core = () => import("./admin-core.server");
/** Åbningstiderne fra databasen, som de er lige nu */
const tider = async () => (await import("./indhold.server")).friskeTider();
const dato = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const tid = z.string().regex(/^\d{2}[:.]\d{2}$/);
const id = z.string().uuid();
const kort = z.string().max(200).optional();

/** Ligger mødet på en lukket dag eller uden for åbningstiden? Åbningstiderne kan være ændret, efter bookingen kom ind */
const lukket = (x) => {
  if (x.status !== "Ny" && x.status !== "Bekræftet") return false;
  const h = dayInfo(...x.dato.split("-").map(Number)).hours, t = toMin(x.tid);
  return !h || t < toMin(h.opens) || t + x.varighed > toMin(h.closes);
};
const aabent = async (d) => { await tider(); return openDays(12).find((x) => x.d === d); };
const medMail = async (r) => (r.ok ? { ...r, data: { ...r.data, mailOpsat: (await import("./mail.server")).mailOpsat() } } : r);

export const hentBookinger = createServerFn({ method: "POST" })
  .validator(z.object({ fra: dato.optional(), til: dato.optional(), status: kort, formaal: kort, maerke: kort, ansvarlig: kort, kilde: kort, q: z.string().max(100).optional(), side: z.number().int().min(1).max(1000).optional(), alt: z.boolean().optional(), nyeste: z.boolean().optional() }))
  .handler(async ({ data }) => {
    const r = await medMail(await (await core()).rpc("adm_bookinger", { p: data }));
    if (r.ok) await tider();
    if (r.ok) r.data.raekker = r.data.raekker.map((x) => ({ ...x, lukket: lukket(x) }));
    return r;
  });
export const hentBooking = createServerFn({ method: "POST" }).validator(z.object({ id })).handler(async ({ data }) => {
  const r = await medMail(await (await core()).rpc("adm_booking", { p_id: data.id }));
  if (r.ok) await tider();
  if (r.ok) r.data.lukket = lukket(r.data);
  return r;
});
/** Samme ledige tider som på den offentlige side. Er det en booking, der skal flyttes, tæller dens egen tid ikke med som optaget */
export const hentLedige = createServerFn({ method: "POST" }).validator(z.object({ id: id.optional() })).handler(async ({ data }) => { await tider(); return (await core()).rpc("adm_ledige", { p_dage: openDays(6), p_id: data.id ?? null }); });

/** Ændrer en booking, og sender derefter kunden en mail. mail: "sendt", "ikke sendt" eller "ingen" (kunden har ingen e-mail, eller mødet er overstået) */
async function medKundemail(r, bid, type) {
  if (!r.ok || !type) return r;
  const c = await core();
  const { mailBooking } = await import("./mail.server");
  const m = await mailBooking(bid, [type]).catch(async () => { await c.noterFejl("mail: booking", "fejl"); return {}; });
  return { ok: true, data: r.data, mail: m?.[type] ?? "ikke sendt" };
}
export const saetStatus = createServerFn({ method: "POST" })
  .validator(z.object({ id, version: z.number().int(), status: z.enum(["Bekræftet", "Gennemført", "Aflyst", "Udeblevet"]), tavs: z.boolean().optional() }))
  .handler(async ({ data: d }) => medKundemail(await (await core()).rpc("adm_booking_status", { p_id: d.id, p_status: d.status, p_version: d.version }), d.id, d.tavs ? null : { Bekræftet: "bekraeftet", Aflyst: "aflyst" }[d.status]));
export const flytBooking = createServerFn({ method: "POST" })
  .validator(z.object({ id, version: z.number().int(), dato, tid }))
  .handler(async ({ data: d }) => {
    const a = await aabent(d.dato);
    if (!a) return { ok: false, fejl: "Butikken har lukket den dag. Vælg en anden." };
    return medKundemail(await (await core()).rpc("adm_booking_flyt", { p_id: d.id, p_dato: d.dato, p_tid: d.tid, p_aaben: a.a, p_luk: a.l, p_version: d.version }), d.id, "flyttet");
  });
export const gemBooking = createServerFn({ method: "POST" })
  .validator(z.object({ id, version: z.number().int(), ansvarlig: id.nullable(), note: z.string().max(4000) }))
  .handler(async ({ data: d }) => (await core()).rpc("adm_booking_gem", { p_id: d.id, p_ansvarlig: d.ansvarlig, p_note: d.note, p_version: d.version }));
export const opretBooking = createServerFn({ method: "POST" })
  .validator(z.object({ purpose: z.string().max(100), brand: z.string().max(100), subject: z.string().max(200), date: dato, time: tid, name: z.string().max(200), phone: z.string().max(40), email: z.string().max(200), message: z.string().max(4000), note: z.string().max(4000), ansvarlig: z.string().max(40), rolex: z.boolean(), fra: id.optional(), lang: z.enum(["da", "en"]) }))
  .handler(async ({ data: d }) => {
    const a = await aabent(d.date);
    if (!a) return { ok: false, fejl: "Butikken har lukket den dag. Vælg en anden." };
    const { rolex, lang, ...p } = d;
    const r = await (await core()).rpc("adm_booking_opret", { p: { ...p, email: p.email.trim(), variant: rolex ? "rolex" : "", details: { lang } }, p_aaben: a.a, p_luk: a.l });
    return medKundemail(r, r.data, "bekraeftet");
  });

/** Mødetider og spærringer: CEO, Digital Arkitekt og Butikschef */
export const hentMoeder = createServerFn({ method: "GET" }).handler(async () => {
  const c = await core();
  const [m, b] = await Promise.all([c.rpc("adm_moeder"), c.rpc("adm_bookinger", { p: { side: 1 } })]);
  if (!m.ok) return m;
  return medMail({ ok: true, data: { ...m.data, spaerringer: b.ok ? b.data.spaerringer : [], testtilstand: (await (await import("./testside.server")).tilstand()).til } });
});
export const gemMoeder = createServerFn({ method: "POST" })
  .validator(z.object({ laengde: z.number(), pause: z.number(), samtidige: z.number(), varsel: z.number(), foerste: z.string().max(5), sidste: z.string().max(5), butik_mail: z.string().max(200) }))
  .handler(async ({ data }) => (await core()).rpc("adm_moeder_gem", { p: data }));
export const spaerTid = createServerFn({ method: "POST" })
  .validator(z.object({ dato, fra: tid, til: tid, grund: z.string().max(200), alligevel: z.boolean() }))
  .handler(async ({ data: d }) => (await core()).rpc("adm_spaer", { p_dato: d.dato, p_fra: d.fra, p_til: d.til, p_grund: d.grund, p_alligevel: d.alligevel }));
export const fjernSpaerring = createServerFn({ method: "POST" }).validator(z.object({ id: z.number().int() })).handler(async ({ data }) => (await core()).rpc("adm_spaer_fjern", { p_id: data.id }));
export const hentStatistik = createServerFn({ method: "GET" }).handler(async () => (await core()).rpc("adm_statistik"));

/** Henvendelser. Søgeord sendes i selve kaldet og står aldrig i adressen */
export const hentHenvendelser = createServerFn({ method: "POST" })
  .validator(z.object({ type: kort, status: kort, ansvarlig: kort, fra: dato.optional(), til: dato.optional(), q: z.string().max(100).optional(), side: z.number().int().min(1).max(1000).optional() }))
  .handler(async ({ data }) => medMail(await (await core()).rpc("adm_henvendelser", { p: data })));
export const hentHenvendelse = createServerFn({ method: "POST" }).validator(z.object({ id })).handler(async ({ data }) => (await core()).rpc("adm_henvendelse", { p_id: data.id }));
export const hentBrugteUre = createServerFn({ method: "GET" }).handler(async () => (await core()).rpc("adm_brugte_ure"));
