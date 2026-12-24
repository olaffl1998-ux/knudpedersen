import { fmtTime } from "@/data/hours";
import { TYPER } from "./indholdstyper";
import { FELTNAVNE, feltvaerdi, fmtDate, handlingsnavn, omraadenavn, rollenavn, visDato, visTid } from "./navne";

/** Gør historikkens rå værdier til almindelige ord. Bruges i listen og i vinduet, hvor en udgave gendannes */
const DAGE = ["Søndag", "Mandag", "Tirsdag", "Onsdag", "Torsdag", "Fredag", "Lørdag"];
const TYPE = Object.fromEntries(Object.entries(TYPER).map(([t, x]) => [x.omraade ?? "historie", t]));
const tiden = (t) => (t?.a && t?.l ? `${fmtTime(t.a)}–${fmtTime(t.l)}` : "lukket");
const erDato = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || "");
const LOG = { bruger: "Bruger", rolle: "Rolle", fra: "Fra", til: "Til", email: "E-mail", slutdato: "Slutdato", antal: "Antal", type: "Type", status: "Status", grund: "Begrundelse", nyhedsbrev: "Tilmeldinger til nyhedsbrev", foer: "Før", efter: "Nu", effekt: "Effekt", maaneder: "Måneder", navn: "Navn" };
const ANDRE = { dato: "Dato", tid: "Tid", status: "Status", kilde: "Kilde", ansvarlig: "Ansvarlig", grund: "Grund", fra: "Fra", til: "Til", i_fokus: "Produkt", antal: "Antal", raekkefoelge: "Rækkefølge", varighed: "Varighed", pause: "Pause", samtidige: "Samtidige bookinger", butik_mail: "Butikkens e-mail", personale: "Personale", formaal: "Formål" };
const almindelig = (v) => (v === null || v === undefined || v === "" ? "tom" : typeof v === "boolean" ? (v ? "ja" : "nej") : Array.isArray(v) ? v.map(almindelig).join(", ") : typeof v === "object" ? Object.entries(v).map(([k, x]) => `${ANDRE[k] ?? k}: ${almindelig(x)}`).join(", ") : erDato(v) ? visDato(v) : /^\d{2}:\d{2}$/.test(v) ? visTid(v) : String(v));

/** [[nøgle, navn, før, efter], …] med de felter, der er forskellige */
export function forskelle(omraade, emne, foer, efter) {
  if (omraade === "aabningstider" && emne === "uge") {
    const f = foer?.uge, e = efter?.uge;
    return [1, 2, 3, 4, 5, 6, 0].filter((i) => JSON.stringify(f?.[i]) !== JSON.stringify(e?.[i])).map((i) => [i, DAGE[i], f ? tiden(f[i]) : "den oprindelige tid", e ? tiden(e[i]) : "den oprindelige tid"]);
  }
  if (omraade === "aabningstider") {
    const v = (x) => (x ? `${tiden(x)}${x.da ? ` (${x.da})` : ""}` : "følger de faste tider og helligdage");
    return [["dag", fmtDate(emne, false, { year: true }), v(foer), v(efter)]];
  }
  const alle = [...new Set([...Object.keys(foer ?? {}), ...Object.keys(efter ?? {})])].filter((k) => JSON.stringify(foer?.[k] ?? null) !== JSON.stringify(efter?.[k] ?? null));
  if (omraade === "produkter") return Object.keys(FELTNAVNE).filter((k) => alle.includes(k)).map((k) => [k, FELTNAVNE[k], feltvaerdi(k, foer?.[k]), k === "billeder" && foer?.billeder?.length === efter?.billeder?.length ? "rækkefølge eller beskrivelse ændret" : feltvaerdi(k, efter?.[k])]);
  if (TYPE[omraade] && emne !== "raekke") return TYPER[TYPE[omraade]].felter.filter(([k]) => alle.includes(k)).map(([k, navn, x]) => [k, navn.replace(" (valgfrit)", ""), ...[foer, efter].map((d) => (x.type === "billede" ? (d?.[k] ? "billede" : "intet billede") : almindelig(d?.[k])))]).map(([k, n, a, b]) => (a === "billede" && b === "billede" ? [k, n, "det tidligere billede", "et andet billede"] : [k, n, a, b]));
  return alle.map((k) => [k, ANDRE[k] ?? k, almindelig(foer?.[k]), almindelig(efter?.[k])]);
}
export const EFFEKTNAVN = { lag: "Sne, der lægger sig", fej: "Fej sneen væk", frost: "Frost på glasset", lys: "Varmt lys", guldstoev: "Guldstøv fra musen", fyrvaerkeri: "Fyrværkeri", nedtaelling: "Nedtælling", grene: "Guldgrene", aeg: "Skjulte guldæg" };
export const HOEJTID = { fra: "slukket", auto: "følger kalenderen", jul: "jul", nytaar: "nytår", valentin: "Valentinsdag", paaske: "påske", ...EFFEKTNAVN };
/** Linjer fra loggen (adgang, testtilstand, eksport, persondata) */
export function logDetaljer(d) {
  const { ret, tilladt, id, booking, ...r } = d || {};
  const l = Object.entries(r).filter(([, v]) => v !== null && v !== "").map(([k, v]) => `${LOG[k] ?? k}: ${["rolle", "fra", "til"].includes(k) ? rollenavn(v) : erDato(v) ? visDato(v) : HOEJTID[v] ?? v}`);
  if (ret) { const [o, h] = ret.split("."); l.push(`${omraadenavn(o)}: ${handlingsnavn(h).toLowerCase()} ${tilladt ? "tilladt" : "ikke tilladt"}`); }
  return l.join(" · ");
}
const HANDLING = { status: "Status ændret", flyttet: "Flyttet", ansvarlig: "Ansvarlig ændret", note: "Note ændret", booking: "Lavet om til booking" };
export const handling = (h) => HANDLING[h] ?? h.replace(/^gendannet \((.*)\)$/, (_, x) => `tidligere udgave gendannet${x === "offentliggjort" ? " og vist på siden" : ""}`).replace(/^./, (x) => x.toUpperCase());
