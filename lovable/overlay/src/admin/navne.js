/** Navne på roller, områder og handlinger, som de vises i admin. Nøglerne er de samme som i databasen */
export const ROLLER = [
  ["ceo", "CEO", "Fuld adgang til alle funktioner, data, brugere og indstillinger."],
  ["digital_arkitekt", "Digital Arkitekt", "Samme fulde adgang som CEO samt systemstatus og teknik."],
  ["butikschef", "Butikschef", "Produkter, priser, bookinger, henvendelser, åbningstider, medarbejdere og statistik."],
  ["salgsraadgiver", "Salgsrådgiver", "Ser produkter, ændrer produktstatus og behandler bookinger og henvendelser om salg."],
  ["urmager_guldsmed", "Urmager og guldsmed", "Behandler bookinger og henvendelser om service og reparation."],
  ["marketing", "Marketing", "Produkttekster, billeder, nyheder, I fokus og kampagner. Ingen kundeoplysninger eller priser."],
  ["gaest", "Gæst", "Kan kun se produkter og anonym statistik."],
];
export const rollenavn = (r) => ROLLER.find((x) => x[0] === r)?.[1] ?? r;
export const erFuld = (r) => r === "ceo" || r === "digital_arkitekt";
export const OMRAADER = [
  ["produkter", "Produkter"], ["produktstatus", "Produktstatus"], ["produkttekster", "Produkttekster"], ["priser", "Priser"], ["import_eksport", "Import og eksport af produkter"], ["billeder", "Billeder"],
  ["bookinger_salg", "Bookinger om salg"], ["bookinger_service", "Bookinger om service"], ["henvendelser_salg", "Henvendelser om salg"], ["henvendelser_service", "Henvendelser om service"],
  ["nyhedsbrev", "Nyhedsbrev"], ["nyheder", "Nyheder"], ["i_fokus", "I fokus"], ["kampagner", "Kampagnebeskeder"], ["aabningstider", "Åbningstider"], ["medarbejdere", "Medarbejderprofiler"], ["statistik", "Statistik"],
];
export const HANDLINGER = [["se", "Se"], ["opret", "Opret"], ["rediger", "Rediger"], ["offentliggoer", "Offentliggør"], ["eksporter", "Eksportér"], ["slet", "Slet"]];
export const omraadenavn = (o) => OMRAADER.find((x) => x[0] === o)?.[1] ?? ({ brugere: "Brugere", login: "Login", eksport: "Eksport", testtilstand: "Testtilstand" })[o] ?? o ?? "";
export const handlingsnavn = (h) => HANDLINGER.find((x) => x[0] === h)?.[1] ?? h;

const TZ = "Europe/Copenhagen";
export const tid = (t) => (t ? new Intl.DateTimeFormat("da-DK", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(new Date(t)).replace(/ kl\. /, " kl. ") : "");
/** 2026-12-24 -> torsdag 24. december 2026 */
export const dag = (d, kort) => (/^\d{4}-\d{2}-\d{2}/.test(d || "") ? new Intl.DateTimeFormat("da-DK", kort ? { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" } : { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(d.slice(0, 10) + "T12:00:00Z")) : d || "");
export const idag = () => new Intl.DateTimeFormat("sv-SE", { timeZone: TZ }).format(new Date());
export const antal = (n, en, flere) => `${n} ${n === 1 ? en : flere}`;
