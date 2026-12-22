import { createServerFn } from "@tanstack/react-start";
import { getRequest, getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { bookableDays, meetingSlots } from "@/data/hours";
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
/** Kan tiden bookes? Samme åbningstider og lukkedage som i kalenderen på siden */
function kanBookes(date, time, rolex) {
  const d = bookableDays(rolex ? 6 : 3).find((x) => x.date === date);
  return !!d && meetingSlots(d.y, d.m, d.d).includes(String(time).replace(".", ":"));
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
    if (rec.mode === "Booking" && !kanBookes(rec.date, rec.time, rec.variant === "rolex")) throw new Error("Tiden kan ikke bookes");
    const c = await core();
    if (await tooMany(c)) throw new Error("For mange henvendelser. Prøv igen om lidt.");
    rec.details = Object.fromEntries(
      Object.entries(data).filter(([k]) => !(k in KNOWN) && !["consent", "website"].includes(k)).slice(0, 30).map(([k, v]) => [clean(k, 60), clean(v, 500)]),
    );
    // Hemmelig nøgle til kundens besøgskort. Databasen gemmer kun en kode, som ikke kan regnes tilbage
    const kort = rec.mode === "Booking" ? [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, "0")).join("") : null;
    let r = await c.srv("srv_indsend", { p: rec, p_kort_hash: kort && (await c.hash(kort)) });
    if (r.status === 404) {
      // Databasen er ikke opdateret endnu: gem som hidtil, uden besøgskort
      r = await c.kald("/rest/v1/henvendelser", { method: "POST", service: true, body: { ...rec, status: "Ny" }, headers: { Prefer: "return=minimal" } });
      if (r.ok) return { ok: true };
    }
    if (!r.ok) await c.noterFejl(`formular: ${rec.mode}`, r.data?.code || r.status);
    if (!r.ok) throw new Error(`Henvendelsen kunne ikke gemmes (${r.status})`);
    return { ok: true, kort };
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

/** Nyheder og arrangementer fra tabellen nyheder (kun publicerede rækker kan læses) */
export const getNews = createServerFn({ method: "GET" }).handler(async () => {
  try {
    await kraevAdgang();
    const r = await (await core()).kald("/rest/v1/nyheder?select=id,type,titel,dato,tidspunkt,tekst,billede,link&publiceret=eq.true&order=dato.desc.nullslast&limit=60");
    return r.ok ? r.data : [];
  } catch {
    return [];
  }
});

/** Kundens besøgskort. Nøglen er hemmelig og tilfældig, og kortet udløber dagen efter besøget. Kontaktoplysninger og noter sendes aldrig med */
export async function kortData(noegle) {
  if (!/^[0-9a-f]{48}$/.test(noegle)) return null;
  const c = await core();
  const r = await c.srv("srv_besoegskort", { p_kort_hash: await c.hash(noegle) });
  if (!r.ok || !r.data) return null;
  // Rolex-bookinger får et neutralt kort uden produkt og mærke
  const { rolex, formaal, emne, maerke, ...k } = r.data;
  return { ...k, en: !!k.en, tid: k.tid.replace(".", ":"), produkt: rolex ? "" : [emne, maerke && !(emne || "").includes(maerke) ? maerke : ""].filter(Boolean).join(", ") || formaal || "" };
}
export const hentKort = createServerFn({ method: "GET" })
  .validator(z.object({ kort: z.string().max(100) }))
  .handler(async ({ data }) => { await kraevAdgang(); return kortData(data.kort); });
