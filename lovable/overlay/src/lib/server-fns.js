import { createServerFn } from "@tanstack/react-start";
import { getRequest, getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { FORMAAL, formaalEn } from "@/data/formaal";
import { openDays } from "@/data/hours";
import { rolexPriceFor } from "@/data/rolex";

const core = () => import("./admin-core.server");
// Linjeskift bevares i beskeder. Andre styretegn fjernes
// eslint-disable-next-line no-control-regex
const clean = (v, max = 2000, linjer = false) => String(v ?? "").replace(linjer ? /[\u0000-\u0009\u000b-\u001f\u007f]/g : /[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);

const KNOWN = { mode: 20, variant: 20, purpose: 100, date: 20, time: 10, name: 200, phone: 40, email: 200, message: 4000, subject: 200, brand: 100 };
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Beskyttelse mod spam: højst 6 indsendelser pr. forbindelse pr. 10 minutter. Tælles i databasen, og adressen gemmes kun som en kode */
async function tooMany(c) {
  const r = await c.srv("srv_forsoeg", { p_noegle: `f:${await c.hash(c.ip())}`, p_maks: 6, p_minutter: 10, p_taeller: true });
  return r.ok && r.data === false;
}
/** Ledige tider til begge bookingforløb. Databasen fjerner optagede tider, spærringer og tider, der ligger for tæt på */
export async function ledige(maaneder) {
  const c = await core();
  try {
    await (await import("./indhold.server")).friskeTider();
    const r = await c.srv("srv_ledige", { p_dage: openDays(maaneder) });
    if (r.ok) return r.data;
    await c.noterFejl("ledige tider", r.data?.code || r.status);
  } catch (e) { await c.noterFejl("ledige tider", String(e?.message || e).slice(0, 80)); }
  return null;
}

/** Testsiden er lukket for andre end inviterede. Det gælder også, når nogen kalder serveren uden om siderne */
async function kraevAdgang() {
  const { harAdgang } = await import("./testside.server");
  if (!(await harAdgang(getRequest()))) throw new Error("Testsiden er lukket");
}
/** Er testtilstand slået til? Styrer den faste besked på siderne med formularer */
export const hentTest = createServerFn({ method: "GET" }).handler(async () => { const { tilstand } = await import("./testside.server"); return { til: (await tilstand()).til }; });

/** Det, der er ændret i admin siden flytningen: rettede, nye og skjulte varer */
export const hentKatalog = createServerFn({ method: "GET" }).handler(async () => { await kraevAdgang(); return (await import("./katalog.server")).katalog(); });

/** Var siden vist med det, serveren huskede, spørger browseren her én gang. null = intet er ændret */
export const hentNyeste = createServerFn({ method: "GET" }).validator(z.object({ k: z.string().max(20), i: z.string().max(20) })).handler(async ({ data }) => {
  await kraevAdgang();
  const [k, i] = await Promise.all([import("./katalog.server").then((m) => m.katalog(true)), import("./indhold.server").then((m) => m.indhold(true))]);
  return (k && k.v !== data.k) || (i && i.v !== data.i) ? { katalog: k, indhold: i } : null;
});

/** Åbningstider, besked øverst, nyheder og andet indhold fra admin. Kun det, der er offentliggjort */
export const hentIndhold = createServerFn({ method: "GET" }).handler(async () => { await kraevAdgang(); return (await import("./indhold.server")).indhold(); });

/** Booking, kontakt og Rolex-formularer. Alle felter kontrolleres her og igen i databasen, og kun serveren kan gemme */
export const submitInquiry = createServerFn({ method: "POST" })
  .validator(z.record(z.string().max(60), z.unknown()))
  .handler(async ({ data }) => {
    await kraevAdgang();
    if (clean(data.website)) return { ok: true }; // honeypot
    const rec = {};
    for (const [k, max] of Object.entries(KNOWN)) rec[k] = clean(data[k], max, k === "message") || null;
    rec.mode = rec.mode === "message" ? "Besked" : "Booking";
    if (!rec.name || !EMAIL.test(rec.email || "") || data.consent !== true) throw new Error("Manglende felter");
    const booking = rec.mode === "Booking";
    // Åbningstiderne hentes lige nu, så en dag, der netop er lukket i admin, ikke kan bookes
    if (booking) await (await import("./indhold.server")).friskeTider();
    const dag = booking && openDays(rec.variant === "rolex" ? 6 : 3).find((x) => x.d === rec.date);
    if (booking && !dag) throw new Error("Tiden kan ikke bookes");
    const c = await core();
    if (await tooMany(c)) throw new Error("For mange henvendelser. Prøv igen om lidt.");
    rec.purpose = FORMAAL.find((x) => x.en === rec.purpose)?.da ?? rec.purpose;
    if (booking && rec.brand === "Not sure yet") rec.brand = "Ved ikke endnu";
    rec.details = Object.fromEntries(
      Object.entries(data).filter(([k]) => !(k in KNOWN) && !["consent", "website"].includes(k)).slice(0, 30).map(([k, v]) => [clean(k, 60), clean(v, 500)]),
    );
    // Kontaktformularen sender ikke sproget med. Det ses på den side, kunden skrev fra
    if (!booking && /^\/en(\/|$)/.test(URL.canParse(getRequestHeader("referer") || "") ? new URL(getRequestHeader("referer")).pathname : "")) rec.details.lang = "en";
    // Databasen kontrollerer tiden igen under en lås, så to kunder aldrig kan få den samme
    const r = booking ? await c.srv("srv_booking", { p: rec, p_aaben: dag.a, p_luk: dag.l }) : await c.srv("srv_besked", { p: rec });
    if (r.data?.message === "OPTAGET") return { ok: false, optaget: true };
    if (!r.ok) await c.noterFejl(`formular: ${rec.mode}`, r.data?.code || r.status);
    if (!r.ok) throw new Error(`Henvendelsen kunne ikke gemmes (${r.status})`);
    // Den er gemt, uanset om mailene kan sendes
    const { mailBesked, mailBooking } = await import("./mail.server");
    if (!booking) {
      if (!r.data.spam) await mailBesked(r.data.id).catch(() => c.noterFejl("mail: ny henvendelse", "fejl"));
      return { ok: true };
    }
    await mailBooking(r.data.id, ["butik", "modtaget"]).catch(() => c.noterFejl("mail: ny booking", "fejl"));
    return { ok: true, kort: r.data.kort };
  });

/** Tilmelding til nyhedsbrev gemmes i tabellen nyhedsbrev (kobles på en udbyder med double opt-in senere) */
export const subscribeNewsletter = createServerFn({ method: "POST" })
  .validator(z.object({ email: z.string().max(200), consent: z.literal(true) }))
  .handler(async ({ data }) => {
    await kraevAdgang();
    const email = clean(data.email, 200).toLowerCase();
    if (!EMAIL.test(email)) throw new Error("Ugyldig e-mail");
    const c = await core();
    if (await tooMany(c)) throw new Error("For mange tilmeldinger. Prøv igen om lidt.");
    const r = await c.kald("/rest/v1/nyhedsbrev", { method: "POST", service: true, body: { email, consent: true }, headers: { Prefer: "return=minimal" } });
    // 409: e-mailen er allerede tilmeldt, og det er fint
    if (!r.ok && r.status !== 409) await c.noterFejl("formular: nyhedsbrev", r.data?.code || r.status);
    if (!r.ok && r.status !== 409) throw new Error(`Tilmeldingen kunne ikke gemmes (${r.status})`);
    return { ok: true };
  });

/** Rolex' vejledende pris må kun vises for besøgende i Danmark (land fra Cloudflare) */
export const getRolexPrice = createServerFn({ method: "GET" })
  .validator(z.object({ rmc: z.string().max(40) }))
  .handler(async ({ data }) => {
    await kraevAdgang();
    const country = (getRequestHeader("cf-ipcountry") || "").toUpperCase();
    return { price: country === "DK" ? rolexPriceFor(data.rmc) : null };
  });

/** Hvad drejer besøget sig om? På kundens sprog. Bruges på besøgskortet og i mails, men aldrig for Rolex-bookinger */
export function omBesoeg({ formaal, emne, maerke, en }) {
  const m = maerke === "Ved ikke endnu" || (emne || "").includes(maerke) ? "" : maerke;
  return [emne, m].filter(Boolean).join(", ") || (en ? formaalEn(formaal) : formaal) || "";
}
/** Kundens besøgskort. Nøglen er hemmelig og tilfældig, og kortet udløber dagen efter besøget. Kontaktoplysninger og noter sendes aldrig med */
export async function kortData(noegle) {
  if (!/^[0-9a-f]{48}$/.test(noegle)) return null;
  const c = await core();
  const r = await c.srv("srv_besoegskort", { p_kort_hash: await c.hash(noegle) });
  if (!r.ok || !r.data) return null;
  // Rolex-bookinger får et neutralt kort uden produkt og mærke
  const { rolex, formaal, emne, maerke, ...k } = r.data;
  return { ...k, en: !!k.en, produkt: rolex ? "" : omBesoeg({ formaal, emne, maerke, en: k.en }) };
}
export const hentKort = createServerFn({ method: "GET" })
  .validator(z.object({ kort: z.string().max(100) }))
  .handler(async ({ data }) => { await kraevAdgang(); return kortData(data.kort); });
