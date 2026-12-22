/**
 * ÅBNINGSTIDER – det ene sted, der styrer åbningstider på hele siden:
 * topbjælken, footeren, kontaktsiden, forsiden, "Åbent nu", Rolex-kontaktsiden og begge bookingforløb.
 *
 * Tiderne rettes i admin under Åbningstider og gemmes i databasen (indstillingen aabningstider). Rammen om siden og serveren
 * lægger dem ind med saetTider(). Tiderne i denne fil gælder kun, indtil nogen har gemt i admin, eller hvis databasen ikke kan svare.
 *   - De faste tider er fra den nuværende knudpedersen.dk.
 *   - Helligdagene regnes ud og er lukkedage, medmindre admin siger andet.
 *   - 31. december er ikke bekræftet: dagen kan ikke bookes og vises som "Kontakt butikken", indtil den er sat i admin.
 */
export type Span = { opens: string; closes: string };
export type DayHours = Span | null; // null = lukket
/** Som det gemmes i databasen: uge har 7 dage fra søndag til lørdag. En dag er null (lukket) eller fra og til */
export type Tid = { a: string; l: string };
export type Tider = { uge?: (Tid | null)[] | null; datoer?: Record<string, { a?: string; l?: string; da?: string; en?: string }> | null };

/** Tiderne, der gælder, indtil nogen har gemt i admin */
export const FAST: readonly DayHours[] = [
  null,
  { opens: "10:00", closes: "17:30" },
  { opens: "10:00", closes: "17:30" },
  { opens: "10:00", closes: "17:30" },
  { opens: "10:00", closes: "17:30" },
  { opens: "10:00", closes: "18:00" },
  { opens: "10:00", closes: "15:00" },
];
/** Faste åbningstider. Indeks 0 = søndag … 6 = lørdag */
export let WEEKLY: readonly DayHours[] = FAST;
/** Bestemte datoer (ÅÅÅÅ-MM-DD) fra admin. Vinder over helligdage og faste tider */
export let SPECIAL: Record<string, { hours: DayHours; da: string; en: string }> = {};
const span = (t?: { a?: string; l?: string } | null): DayHours => (t?.a && t.l ? { opens: t.a, closes: t.l } : null);
export function saetTider(t: Tider | null | undefined) {
  WEEKLY = t?.uge?.length === 7 ? t.uge.map(span) : FAST;
  SPECIAL = Object.fromEntries(Object.entries(t?.datoer ?? {}).map(([d, x]) => [d, { hours: span(x), da: x.da || "", en: x.en || x.da || "" }]));
}

const DAGE = [["Søndag", "Sunday"], ["Mandag", "Monday"], ["Tirsdag", "Tuesday"], ["Onsdag", "Wednesday"], ["Torsdag", "Thursday"], ["Fredag", "Friday"], ["Lørdag", "Saturday"]] as const;
export type Gruppe = { da: string; en: string; days: number[]; schema: string[]; hours: DayHours };
/** Ugen fra mandag til søndag. Dage i træk med samme tid står på én linje, fx "Mandag–torsdag" */
export function weekGroups(): Gruppe[] {
  const ud: Gruppe[] = [];
  for (const d of [1, 2, 3, 4, 5, 6, 0]) {
    const h = WEEKLY[d], sidst = ud[ud.length - 1];
    if (sidst && sidst.hours?.opens === h?.opens && sidst.hours?.closes === h?.closes) { sidst.days.push(d); sidst.schema.push(DAGE[d][1]); }
    else ud.push({ da: "", en: "", days: [d], schema: [DAGE[d][1]], hours: h });
  }
  for (const g of ud) {
    const a = DAGE[g.days[0]], b = DAGE[g.days[g.days.length - 1]];
    g.da = a === b ? a[0] : `${a[0]}–${b[0].toLowerCase()}`;
    g.en = a === b ? a[1] : `${a[1]}–${b[1]}`;
  }
  return ud;
}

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

/** Dagen uden de særlige tider fra admin: helligdag, nytårsaften eller den faste tid */
export function grundDag(y: number, m: number, d: number): DayInfo {
  const date = isoDate(y, m, d);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const hol = holidays(y)[date];
  if (hol) return { date, dow, hours: null, special: hol };
  if (m === 12 && d === 31 && WEEKLY[dow]) {
    return { date, dow, hours: null, special: { da: "Nytårsaften", en: "New Year's Eve" }, ask: true };
  }
  return { date, dow, hours: WEEKLY[dow] };
}
/** Åbningstid en bestemt dato (år, måned 1–12, dag) */
export function dayInfo(y: number, m: number, d: number): DayInfo {
  const g = grundDag(y, m, d), x = SPECIAL[g.date];
  return x ? { date: g.date, dow: g.dow, hours: x.hours, special: { da: x.da, en: x.en } } : g;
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
    // Dage, der altid er lukket, nævnes ikke særskilt, medmindre der er åbent netop den dag
    if (info.special && !(WEEKLY[info.dow] === null && info.hours === null)) out.push(info);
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
