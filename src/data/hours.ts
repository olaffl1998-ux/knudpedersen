/**
 * ÅBNINGSTIDER – den eneste fil, der styrer åbningstider på hele siden:
 * topbjælken, footeren, kontaktsiden, forsiden, "Åbent nu", Rolex-kontaktsiden og begge bookingforløb.
 *
 * TIL BUTIKKEN – BEKRÆFT VENLIGST:
 *   [ ] De faste ugentlige åbningstider nedenfor (fra den nuværende knudpedersen.dk)
 *   [ ] Lukkedagene: 24., 25. og 26. december, 1. januar, skærtorsdag, langfredag, påskedag,
 *       2. påskedag, Kristi himmelfartsdag, pinsedag, 2. pinsedag og 5. juni (grundlovsdag)
 *   [ ] Åbningstiden 31. december: ret NEW_YEARS_EVE nedenfor (indtil da er dagen spærret for booking og vist som "Kontakt butikken")
 *   [ ] Eventuelle særlige åbningstider (fx udvidede åbningstider i december)
 * Sæt CONFIRMED_BY_STORE til true, når listen er gennemgået.
 */
export const CONFIRMED_BY_STORE = false;

export type Span = { opens: string; closes: string };
export type DayHours = Span | null; // null = lukket

/** Faste åbningstider. Indeks 0 = søndag … 6 = lørdag */
export const WEEKLY: readonly DayHours[] = [
  null,
  { opens: "10:00", closes: "17:30" },
  { opens: "10:00", closes: "17:30" },
  { opens: "10:00", closes: "17:30" },
  { opens: "10:00", closes: "17:30" },
  { opens: "10:00", closes: "18:00" },
  { opens: "10:00", closes: "15:00" },
];

/** Grupper til visning i tabeller (dansk/engelsk) */
export const WEEKLY_GROUPS = [
  { da: "Mandag–torsdag", en: "Monday–Thursday", days: [1, 2, 3, 4], schema: ["Monday", "Tuesday", "Wednesday", "Thursday"] },
  { da: "Fredag", en: "Friday", days: [5], schema: ["Friday"] },
  { da: "Lørdag", en: "Saturday", days: [6], schema: ["Saturday"] },
] as const;

/**
 * ÅBNINGSTID 31. DECEMBER – ret kun her.
 *   confirmed: false  → dagen er spærret i begge bookingforløb og vises som "Kontakt butikken"
 *   confirmed: true   → hours gælder: { opens: "10:00", closes: "14:00" } eller null (lukket)
 */
export const NEW_YEARS_EVE: { confirmed: boolean; hours: DayHours } = { confirmed: false, hours: null };

/**
 * Særlige åbningstider for enkelte datoer (ÅÅÅÅ-MM-DD). Vinder over alt andet.
 * Eksempel: "2027-12-20": { opens: "10:00", closes: "20:00" }   eller   "2027-07-15": null (lukket)
 */
export const SPECIAL: Record<string, { hours: DayHours; da: string; en: string }> = {};

// ---------------------------------------------------------------------------------------------

const p2 = (n: number) => String(n).padStart(2, "0");
export const isoDate = (y: number, m: number, d: number) => `${y}-${p2(m)}-${p2(d)}`;

/** Påskedag (gregoriansk, anonym algoritme) */
function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return Date.UTC(y, month - 1, day);
}
const plus = (t: number, days: number) => { const d = new Date(t + days * 864e5); return isoDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); };

/** Lukkedage for et år: dato → navn */
export function holidays(y: number): Record<string, { da: string; en: string }> {
  const e = easter(y);
  return {
    [isoDate(y, 1, 1)]: { da: "Nytårsdag", en: "New Year's Day" },
    [plus(e, -3)]: { da: "Skærtorsdag", en: "Maundy Thursday" },
    [plus(e, -2)]: { da: "Langfredag", en: "Good Friday" },
    [plus(e, 0)]: { da: "Påskedag", en: "Easter Sunday" },
    [plus(e, 1)]: { da: "2. påskedag", en: "Easter Monday" },
    [plus(e, 39)]: { da: "Kristi himmelfartsdag", en: "Ascension Day" },
    [plus(e, 49)]: { da: "Pinsedag", en: "Whit Sunday" },
    [plus(e, 50)]: { da: "2. pinsedag", en: "Whit Monday" },
    [isoDate(y, 6, 5)]: { da: "Grundlovsdag", en: "Constitution Day" },
    [isoDate(y, 12, 24)]: { da: "Juleaften", en: "Christmas Eve" },
    [isoDate(y, 12, 25)]: { da: "1. juledag", en: "Christmas Day" },
    [isoDate(y, 12, 26)]: { da: "2. juledag", en: "Boxing Day" },
  };
}

/** ask = åbningstiden er ikke bekræftet endnu: kan ikke bookes og vises som "Kontakt butikken" */
export type DayInfo = { date: string; dow: number; hours: DayHours; special?: { da: string; en: string }; ask?: boolean };

/** Åbningstid en bestemt dato (år, måned 1–12, dag) */
export function dayInfo(y: number, m: number, d: number): DayInfo {
  const date = isoDate(y, m, d);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  if (SPECIAL[date]) return { date, dow, hours: SPECIAL[date].hours, special: { da: SPECIAL[date].da, en: SPECIAL[date].en } };
  const hol = holidays(y)[date];
  if (hol) return { date, dow, hours: null, special: hol };
  if (m === 12 && d === 31) {
    const special = { da: "Nytårsaften", en: "New Year's Eve" };
    return NEW_YEARS_EVE.confirmed ? { date, dow, hours: NEW_YEARS_EVE.hours, special } : { date, dow, hours: null, special, ask: true };
  }
  return { date, dow, hours: WEEKLY[dow] };
}

/** Dato og klokkeslæt lige nu i Danmark (Europe/Copenhagen), uanset hvor den besøgende er */
export function dkNow(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Copenhagen", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(now).map((x) => [x.type, x.value]));
  return { y: +parts.year, m: +parts.month, d: +parts.day, mins: (+parts.hour % 24) * 60 + +parts.minute };
}

/** Lægger dage til en dato (y, m, d) */
export function addDays(y: number, m: number, d: number, n: number) {
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

export const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };

/** Kommende dage med afvigende åbningstid (lukkedage, nytårsaften, særlige tider), fx de næste 45 dage */
export function upcomingSpecial(days = 45, now = new Date()): DayInfo[] {
  const t = dkNow(now);
  const out: DayInfo[] = [];
  for (let i = 0; i <= days; i++) {
    const x = addDays(t.y, t.m, t.d, i);
    const info = dayInfo(x.y, x.m, x.d);
    // Søndage er altid lukket og nævnes ikke særskilt, medmindre der er en særlig åbningstid
    if (info.special && !(info.dow === 0 && info.hours === null && !SPECIAL[info.date])) out.push(info);
  }
  return out;
}

/** Mødetider af én time en bestemt dato. Bruges kun, når de ledige tider ikke kan hentes fra serveren (se src/lib/ledige.ts) */
export function meetingSlots(y: number, m: number, d: number): string[] {
  const h = dayInfo(y, m, d).hours;
  if (!h) return [];
  const out: string[] = [];
  for (let t = toMin(h.opens); t + 60 <= toMin(h.closes); t += 60) out.push(`${p2(Math.floor(t / 60))}:${p2(t % 60)}`);
  return out;
}

/** Dage med åbent et antal måneder frem, også i dag: åbning og lukning i minutter fra midnat */
export function openDays(months = 3, now = new Date()) {
  const t = dkNow(now);
  const out: { d: string; a: number; l: number }[] = [];
  const endT = Date.UTC(t.y, t.m - 1 + months, t.d);
  for (let i = 0; ; i++) {
    const x = addDays(t.y, t.m, t.d, i);
    if (Date.UTC(x.y, x.m - 1, x.d) > endT) break;
    const i2 = dayInfo(x.y, x.m, x.d);
    if (i2.hours) out.push({ d: i2.date, a: toMin(i2.hours.opens), l: toMin(i2.hours.closes) });
  }
  return out;
}

/** Dage, der kan bookes, hvis de ledige tider ikke kan hentes: fra i morgen og et antal måneder frem */
export function bookableDays(months = 3, now = new Date()) {
  const t = dkNow(now);
  const out: { y: number; m: number; d: number; date: string }[] = [];
  const endT = Date.UTC(t.y, t.m - 1 + months, t.d);
  for (let i = 1; ; i++) {
    const x = addDays(t.y, t.m, t.d, i);
    if (Date.UTC(x.y, x.m - 1, x.d) > endT) break;
    if (meetingSlots(x.y, x.m, x.d).length) out.push({ ...x, date: isoDate(x.y, x.m, x.d) });
  }
  return out;
}

export const fmtTime = (t: string, en = false) => (en ? t : t.replace(":", "."));

const DA_DAYS = ["søndag", "mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag"];
const DA_MONTHS = ["januar", "februar", "marts", "april", "maj", "juni", "juli", "august", "september", "oktober", "november", "december"];
/** Dato som "Torsdag 24. december" (dansk: måned med lille, ugedag med stort først i teksten, cap=false midt i en sætning)
    eller "Thursday 24 December" (engelsk). ISO-dato ÅÅÅÅ-MM-DD */
export function fmtDate(iso: string, en = false, opts: { year?: boolean; cap?: boolean } = {}) {
  const [y, m, d] = iso.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  if (en) return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", ...(opts.year ? { year: "numeric" } : {}), timeZone: "UTC" }).replace(",", "");
  const wd = opts.cap === false ? DA_DAYS[dow] : DA_DAYS[dow][0].toUpperCase() + DA_DAYS[dow].slice(1);
  return `${wd} ${d}. ${DA_MONTHS[m - 1]}${opts.year ? ` ${y}` : ""}`;
}
/** "kl. 10.00" / "10:00" med hårdt mellemrum, så det aldrig deles over to linjer */
export const fmtKl = (t: string, en = false) => (en ? t : `kl.\u00A0${fmtTime(t)}`);
