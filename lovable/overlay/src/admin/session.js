import { redirect } from "@tanstack/react-router";
import { hentMig } from "@/lib/admin-fns";

/**
 * Hvem er logget ind? Browseren husker svaret, så sideskift ikke venter, og spørger igen i baggrunden, når det er over et minut gammelt.
 * Det styrer kun, hvad der vises. Serveren og databasen kontrollerer altid rettigheden selv
 */
let gemt = null;
let hentet = 0;
// Kun ved login og log ud. Efter en ændring bruges opdaterMig, ellers venter næste klik på serveren, og hele siden bygges op igen
export const glemMig = () => { gemt = null; };
export const huskMig = (m) => { if (!gemt) { gemt = m; hentet = Date.now(); } };
export async function hvemErJeg() {
  if (typeof window === "undefined") return hentMig();
  if (gemt) {
    if (Date.now() - hentet > 60_000) {
      hentet = Date.now();
      hentMig().then((m) => { if (m.adgang) gemt = m; else if (!m.fejl) { gemt = null; window.location.assign("/admin/login"); } }).catch(() => null);
    }
    return gemt;
  }
  const m = await hentMig();
  if (m.adgang) { gemt = m; hentet = Date.now(); }
  return m;
}
/** Spørger igen med det samme. false, hvis der ikke er forbindelse, og så beholdes det, vi ved */
export async function opdaterMig() {
  try {
    const m = await hentMig();
    if (m.adgang) { gemt = m; hentet = Date.now(); return true; }
    if (!m.fejl) { gemt = null; window.location.assign("/admin/login"); }
  } catch { /* uden forbindelse */ }
  return false;
}
export async function kraevLogin() {
  const mig = await hvemErJeg();
  if (mig.adgang) return { mig };
  if (mig.fejl) throw new Error(mig.fejl);
  throw redirect({ to: mig.tofaktor ? "/admin/to-trin" : "/admin/login" });
}
export const kan = (mig, omraade, handling = "se") => !!mig?.rettigheder?.includes(`${omraade}.${handling}`);
