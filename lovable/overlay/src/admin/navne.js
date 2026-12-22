/** Navne på roller, områder og handlinger, som de vises i admin. Nøglerne er de samme som i databasen */
export const ROLLER = [
  ["ceo", "CEO", "Fuld adgang til alle funktioner, data, brugere og indstillinger."],
  ["digital_arkitekt", "Digital Arkitekt", "Samme fulde adgang som CEO samt systemstatus og teknik."],
  ["butikschef", "Butikschef", "Produkter, priser, bookinger, henvendelser, åbningstider, indhold på siden og statistik."],
  ["salgsraadgiver", "Salgsrådgiver", "Ser produkter, ændrer produktstatus og behandler bookinger og henvendelser om salg og kan sætte særlige åbningstider."],
  ["urmager_guldsmed", "Urmager og guldsmed", "Behandler bookinger og henvendelser om service og reparation."],
  ["marketing", "Marketing", "Produkttekster, billeder, nyheder, I fokus, kampagner og medarbejdertekster. Ingen kundeoplysninger eller priser."],
  ["gaest", "Gæst", "Kan kun se produkter og anonym statistik."],
];
export const rollenavn = (r) => ROLLER.find((x) => x[0] === r)?.[1] ?? r;
export const erFuld = (r) => r === "ceo" || r === "digital_arkitekt";
export const OMRAADER = [
  ["produkter", "Produkter"], ["produktstatus", "Produktstatus"], ["produkttekster", "Produkttekster"], ["priser", "Priser"], ["import_eksport", "Import og eksport af produkter"], ["billeder", "Billeder"],
  ["bookinger_salg", "Bookinger om salg"], ["bookinger_service", "Bookinger om service"], ["henvendelser_salg", "Henvendelser om salg"], ["henvendelser_service", "Henvendelser om service"],
  ["nyhedsbrev", "Nyhedsbrev"], ["nyheder", "Nyheder"], ["i_fokus", "I fokus"], ["kampagner", "Kampagnebannere"], ["aabningstider", "Faste åbningstider"], ["saerlige_tider", "Særlige åbningstider"], ["topbesked", "Besked øverst på siden"], ["medarbejdere", "Medarbejderprofiler"], ["medarbejdertekster", "Medarbejdertekster"], ["servicepriser", "Servicepriser"], ["statistik", "Statistik"],
];
export const HANDLINGER = [["se", "Se"], ["opret", "Opret"], ["rediger", "Rediger"], ["offentliggoer", "Offentliggør"], ["eksporter", "Eksportér"], ["slet", "Slet"]];
export const omraadenavn = (o) => OMRAADER.find((x) => x[0] === o)?.[1] ?? ({ brugere: "Brugere", login: "Login", eksport: "Eksport", testtilstand: "Testtilstand", moeder: "Mødetider", persondata: "Persondata", bookinger: "Bookinger", henvendelser: "Henvendelser", historie: "Historien", indhold: "Indhold" })[o] ?? o ?? "";
export const handlingsnavn = (h) => HANDLINGER.find((x) => x[0] === h)?.[1] ?? h;

const TZ = "Europe/Copenhagen";
export const tid = (t) => (t ? new Intl.DateTimeFormat("da-DK", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(new Date(t)).replace(/ kl\. /, " kl. ") : "");
/** 2026-12-24 -> torsdag 24. december 2026 */
export const dag = (d, kort) => (/^\d{4}-\d{2}-\d{2}/.test(d || "") ? new Intl.DateTimeFormat("da-DK", kort ? { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" } : { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(d.slice(0, 10) + "T12:00:00Z")) : d || "");
export const idag = () => new Intl.DateTimeFormat("sv-SE", { timeZone: TZ }).format(new Date());
export const antal = (n, en, flere) => `${n} ${n === 1 ? en : flere}`;

/* ---- Produkter ---- */
export const KATEGORIER = [["ur", "Ure"], ["smykke", "Smykker"], ["pen", "Penne"], ["tilbehoer", "Tilbehør"]];
export const STATUSSER = ["I butikken", "Kan skaffes", "Spørg butikken", "Udgået"];
export const SYNLIGHEDER = ["Kladde", "Offentliggjort", "Arkiveret"];
export const TYPER = ["Ringe", "Øreringe", "Halskæder", "Armbånd", "Manchetknapper", "Andet"];
export const FELTNAVNE = {
  kategori: "Kategori", maerke: "Mærke", navn: "Model", navn_en: "Model (engelsk)", ref: "Reference", pris: "Pris", stoerrelse: "Størrelse", materiale: "Materiale", urvaerk: "Urværk", vandtaethed: "Vandtæthed", leveres_paa: "Leveres på",
  kollektion: "Kollektion", skive: "Skive", type: "Type", tekst_da: "Beskrivelse (dansk)", tekst_en: "Beskrivelse (engelsk)", billeder: "Billeder", status: "Status", synlighed: "Synlighed", gennemgaaet: "Sidst gennemgået", i_fokus: "I fokus",
};
export const kr = (n) => (n ? `${Number(n).toLocaleString("da-DK")} kr.` : "Pris på forespørgsel");
/** Sådan vises en værdi i historikken og i importens forhåndsvisning */
export const feltvaerdi = (k, v) => (k === "pris" ? kr(v) : v === null || v === undefined || v === "" ? "tom" : k === "billeder" ? antal(v.length, "billede", "billeder") : k === "kategori" ? KATEGORIER.find((x) => x[0] === v)?.[1] ?? v : k === "gennemgaaet" ? tid(v) : String(v));
