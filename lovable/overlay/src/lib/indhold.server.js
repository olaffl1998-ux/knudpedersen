import { fastIndhold, saetIndhold } from "@/data/indhold";
import { hash, kald, srv } from "./admin-core.server";
import { bagefter } from "./gemt.server";

let gemt = null, hentet = 0;
const FRISK = 15_000, HUSK = 3_600_000;
let igang = 0;
// Hentningernes rækkefølge (se katalog.server.js)
let nr = 0, sidst = 0, forGammel = 0;
/** Det offentliggjorte indhold. Kan databasen ikke svare, vises det sidst kendte eller den faste kopi */
export async function indhold(nyeste) {
  const alder = Date.now() - hentet;
  // Højst en time gammelt: vis det med det samme, og hent det nye bagefter (se katalog.server.js)
  if (gemt && !nyeste && alder >= FRISK && alder < HUSK && (Date.now() - igang < 5000 || bagefter(() => { igang = Date.now(); return hentNyt(); }))) { saetIndhold(gemt); return { ...gemt, gammel: true }; }
  // Hver forespørgsel henter selv. På serveren må to forespørgsler ikke vente på det samme kald: afbryder den første kunde, hænger de andre
  if (!gemt || Date.now() - hentet >= FRISK) await hentNyt();
  saetIndhold(gemt);
  return gemt;
}
const spoerg = () => Promise.race([
  kald("/rest/v1/rpc/pub_indhold", { method: "POST", body: {} }).catch(() => ({ ok: false })),
  new Promise((ok) => setTimeout(() => ok({ ok: false }), 4000)),
]);
let proevet = false;
/** Første gang: læg kampagner og historien fra sidens filer i databasen. Databasen sørger for, at det kun sker én gang */
async function start() {
  if (proevet) return false;
  proevet = true;
  const r = await srv("srv_indhold_start", { p: fastIndhold() }).catch(() => ({ ok: false }));
  if (!r.ok) proevet = false;
  return r.ok;
}
async function hentNyt() {
  const min = ++nr;
  let r = await spoerg();
  if (r.ok && r.data && !r.data.startet && (await start())) r = await spoerg();
  igang = 0;
  if (!r.ok || !r.data) { if (min > forGammel) hentet = Date.now(); return; }
  const ny = { v: (await hash(JSON.stringify(r.data))).slice(0, 12), b: process.env.SUPABASE_URL || "", ...r.data };
  if (gemt && (min < sidst || min <= forGammel)) return;
  sidst = min; gemt = ny; hentet = Date.now();
}
export const glemIndhold = () => { hentet = 0; forGammel = nr; };
/** Før en booking kontrolleres, bruges de åbningstider, der står i databasen lige nu */
export async function friskeTider() { hentet = 0; await indhold(true); }
/** Kampagner og historie skal være i databasen, før de vises i admin, også når ingen har åbnet den offentlige side endnu */
export const sikrIndhold = () => (gemt?.startet ? null : indhold().catch(() => null));
