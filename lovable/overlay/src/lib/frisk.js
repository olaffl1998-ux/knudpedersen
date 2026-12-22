import { hentNyeste } from "@/lib/server-fns";
import { saetKatalog } from "@/data/katalog";
import { saetIndhold } from "@/data/indhold";

/** Henter det nyeste fra databasen, før siden vises. Bruges kun, når siden ikke findes i det, serveren husker */
export async function hentFrisk() {
  const n = await hentNyeste({ data: { k: "", i: "" } }).catch(() => null);
  if (n) { saetKatalog(n.katalog); saetIndhold(n.indhold); }
}
