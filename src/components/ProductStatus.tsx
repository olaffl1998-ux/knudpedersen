import type { Ekstra } from "@/data/katalog";

const EN: Record<string, string> = { "I butikken": "In the store", "Kan skaffes": "Can be ordered", "Udgået": "Discontinued" };
export const statusText = (s: Ekstra["status"], en: boolean) => (!s || s === "Spørg butikken" ? "" : en ? EN[s] : s);
/** Status fra admin. "Spørg butikken" vises ikke her, for linket under knapperne siger det allerede */
export default function ProductStatus({ status, en }: { status?: Ekstra["status"]; en: boolean }) {
  const t = statusText(status, en);
  return t ? <p className={`pdp__status${status === "I butikken" ? " is-in" : ""}`}>{t}</p> : null;
}
/** Til søgemaskiner: varerne sælges kun i butikken */
export const availability = (s: Ekstra["status"]) => `https://schema.org/${s === "Udgået" ? "Discontinued" : "InStoreOnly"}`;
