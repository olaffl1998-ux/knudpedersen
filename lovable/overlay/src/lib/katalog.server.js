import { modelRaekker } from "@/data/catalog";
import { pieceRaekker } from "@/data/jewellery";
import { penRaekker } from "@/data/pens";
import { kald, srv, hash } from "./admin-core.server";
import { bagefter } from "./gemt.server";

/** Varerne, som de står i sidens tekstfiler (den faste kopi) */
export const fasteRaekker = () => [...modelRaekker(), ...pieceRaekker(), ...penRaekker()];

const FELTER = ["navn", "navn_en", "ref", "pris", "stoerrelse", "materiale", "urvaerk", "vandtaethed", "leveres_paa", "kollektion", "skive", "type", "tekst_da", "tekst_en", "billeder", "status"];
const tom = (v) => (v === undefined || v === "" ? null : v);
const FAST = { status: "Spørg butikken" };
export function forskel(db, faste, base) {
  const f = new Map(faste.map((r) => [r.noegle, r])), r = {}, n = [];
  for (const p of db.produkter) {
    const g = f.get(p.noegle);
    if (!g) { n.push(p); continue; }
    const d = {};
    for (const k of FELTER) { const a = tom(p[k]), b = tom(g[k]) ?? FAST[k] ?? null; if (JSON.stringify(a) !== JSON.stringify(b)) d[k] = a; }
    if (Object.keys(d).length) r[p.noegle] = d;
  }
  return { b: base, r, n, s: db.skjult, f: db.fokus ?? null };
}

let gemt = null, hentet = 0, raa = null;
const FRISK = 15_000, HUSK = 3_600_000;
let igang = 0;
/** Kan databasen ikke svare, vises de sidst kendte varer eller den faste kopi */
export async function katalog(nyeste) {
  const alder = Date.now() - hentet;
  if (gemt && alder < FRISK) return gemt;
  // Højst en time gammelt: vis det med det samme, og hent det nye bagefter. hentet er 0, når noget lige er ændret i admin, og så ventes der
  if (gemt && !nyeste && alder < HUSK && (Date.now() - igang < 5000 || bagefter(() => { igang = Date.now(); return hentNyt(); }))) return { ...gemt, gammel: true };
  // Hver forespørgsel henter selv. På serveren må to forespørgsler ikke vente på det samme kald: afbryder den første kunde, hænger de andre
  return hentNyt();
}
async function hentNyt() {
  const r = await Promise.race([
    kald("/rest/v1/rpc/pub_katalog", { method: "POST", body: {} }).catch(() => ({ ok: false })),
    new Promise((ok) => setTimeout(() => ok({ ok: false }), 4000)),
  ]);
  igang = 0;
  hentet = Date.now();
  if (!r.ok || !r.data) return gemt;
  // Er intet ændret, skal varerne ikke sammenlignes igen
  const nu = JSON.stringify(r.data);
  if (gemt && r.data.flyttet && nu === raa) return gemt;
  raa = nu;
  const db = r.data.flyttet ? r.data : (await flyt()) ? { produkter: [], skjult: [], fokus: null } : r.data;
  const d = forskel(db, fasteRaekker(), process.env.SUPABASE_URL || "");
  gemt = { v: (await hash(JSON.stringify(d))).slice(0, 12), ...d };
  return gemt;
}
/** Første gang: flyt alle varer fra tekstfilerne til databasen. Databasen sørger for, at det kun sker én gang */
let proevet = false;
export async function flyt() {
  if (proevet) return false;
  proevet = true;
  const r = await srv("srv_produkter_start", { p_produkter: fasteRaekker().map((x, i) => ({ ...x, raekke: i })) }).catch(() => ({ ok: false }));
  if (!r.ok) proevet = false;
  return r.ok;
}
/** Flytningen må ikke vente på, at nogen åbner den offentlige side først. Ellers er admin tom ved den første åbning */
export const sikrFlyttet = () => (gemt ? null : katalog().catch(() => null));
export const glemKatalog = () => { hentet = 0; };
