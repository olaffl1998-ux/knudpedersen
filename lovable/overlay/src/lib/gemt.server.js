/**
 * Varer, indhold og testtilstand huskes på serveren. Er det huskede lidt gammelt, vises siden straks med det, vi har, og det nye hentes
 * bagefter, så den besøgende ikke venter på databasen. Browseren spørger så én gang, om noget er ændret (RootComponent i __root.jsx).
 * På Cloudflare må arbejde kun fortsætte efter svaret med waitUntil. Findes den ikke, ventes der som før
 */
import { getRequest } from "@tanstack/react-start/server";

const cloudflare = () => typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";
/** Kør arbejdet bagefter. false = det kan ikke lade sig gøre her, så der skal ventes */
export function bagefter(arbejde) {
  let req = null;
  try { req = getRequest(); } catch { /* uden for en forespørgsel */ }
  const w = req?.waitUntil;
  if (typeof w === "function") { try { w.call(req, arbejde().catch(() => null)); return true; } catch { return false; } }
  if (cloudflare()) return false;
  arbejde().catch(() => null);
  return true;
}
