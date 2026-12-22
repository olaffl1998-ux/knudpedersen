/** Tiderne, der gælder, indtil nogen har gemt i admin */
export const FAST = [
    null,
    { opens: "10:00", closes: "17:30" },
    { opens: "10:00", closes: "17:30" },
    { opens: "10:00", closes: "17:30" },
    { opens: "10:00", closes: "17:30" },
    { opens: "10:00", closes: "18:00" },
    { opens: "10:00", closes: "15:00" },
];
/** Faste åbningstider. Indeks 0 = søndag … 6 = lørdag */
export let WEEKLY = FAST;
/** Bestemte datoer (ÅÅÅÅ-MM-DD) fra admin. Vinder over helligdage og faste tider */
export let SPECIAL = {};
const span = (t) => (t?.a && t.l ? { opens: t.a, closes: t.l } : null);
export function saetTider(t) {
    WEEKLY = t?.uge?.length === 7 ? t.uge.map(span) : FAST;
    SPECIAL = Object.fromEntries(Object.entries(t?.datoer ?? {}).map(([d, x]) => [d, { hours: span(x), da: x.da || "", en: x.en || x.da || "" }]));
}
const DAGE = [["Søndag", "Sunday"], ["Mandag", "Monday"], ["Tirsdag", "Tuesday"], ["Onsdag", "Wednesday"], ["Torsdag", "Thursday"], ["Fredag", "Friday"], ["Lørdag", "Saturday"]];
/** Ugen fra mandag til søndag. Dage i træk med samme tid står på én linje, fx "Mandag–torsdag" */
export function weekGroups() {
    const ud = [];
    for (const d of [1, 2, 3, 4, 5, 6, 0]) {
        const h = WEEKLY[d], sidst = ud[ud.length - 1];
        if (sidst && sidst.hours?.opens === h?.opens && sidst.hours?.closes === h?.closes) {
            sidst.days.push(d);
            sidst.schema.push(DAGE[d][1]);
        }
        else
            ud.push({ da: "", en: "", days: [d], schema: [DAGE[d][1]], hours: h });
    }
    for (const g of ud) {
        const a = DAGE[g.days[0]], b = DAGE[g.days[g.days.length - 1]];
        g.da = a === b ? a[0] : `${a[0]}–${b[0].toLowerCase()}`;
        g.en = a === b ? a[1] : `${a[1]}–${b[1]}`;
    }
    return ud;
}
// ---------------------------------------------------------------------------------------------
const p2 = (n) => String(n).padStart(2, "0");
export const isoDate = (y, m, d) => `${y}-${p2(m)}-${p2(d)}`;
/** Påskedag (gregoriansk, anonym algoritme) */
function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return Date.UTC(y, month - 1, day);
}
const plus = (t, days) => { const d = new Date(t + days * 864e5); return isoDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); };
/** Lukkedage for et år: dato → navn */
export function holidays(y) {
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
/** Dagen uden de særlige tider fra admin: helligdag, nytårsaften eller den faste tid */
export function grundDag(y, m, d) {
    const date = isoDate(y, m, d);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const hol = holidays(y)[date];
    if (hol)
        return { date, dow, hours: null, special: hol };
    if (m === 12 && d === 31 && WEEKLY[dow]) {
        return { date, dow, hours: null, special: { da: "Nytårsaften", en: "New Year's Eve" }, ask: true };
    }
    return { date, dow, hours: WEEKLY[dow] };
}
/** Åbningstid en bestemt dato (år, måned 1–12, dag) */
export function dayInfo(y, m, d) {
    const g = grundDag(y, m, d), x = SPECIAL[g.date];
    return x ? { date: g.date, dow: g.dow, hours: x.hours, special: { da: x.da, en: x.en } } : g;
}
/** Dato og klokkeslæt lige nu i Danmark (Europe/Copenhagen), uanset hvor den besøgende er */
export function dkNow(now = new Date()) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Copenhagen", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(now).map((x) => [x.type, x.value]));
    return { y: +parts.year, m: +parts.month, d: +parts.day, mins: (+parts.hour % 24) * 60 + +parts.minute };
}
/** Lægger dage til en dato (y, m, d) */
export function addDays(y, m, d, n) {
    const t = new Date(Date.UTC(y, m - 1, d + n));
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}
export const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
/** Kommende dage med afvigende åbningstid (lukkedage, nytårsaften, særlige tider), fx de næste 45 dage */
export function upcomingSpecial(days = 45, now = new Date()) {
    const t = dkNow(now);
    const out = [];
    for (let i = 0; i <= days; i++) {
        const x = addDays(t.y, t.m, t.d, i);
        const info = dayInfo(x.y, x.m, x.d);
        // Dage, der altid er lukket, nævnes ikke særskilt, medmindre der er åbent netop den dag
        if (info.special && !(WEEKLY[info.dow] === null && info.hours === null))
            out.push(info);
    }
    return out;
}
/** Mødetider af én time en bestemt dato. Bruges kun, når de ledige tider ikke kan hentes fra serveren (se src/lib/ledige.ts) */
export function meetingSlots(y, m, d) {
    const h = dayInfo(y, m, d).hours;
    if (!h)
        return [];
    const out = [];
    for (let t = toMin(h.opens); t + 60 <= toMin(h.closes); t += 60)
        out.push(`${p2(Math.floor(t / 60))}:${p2(t % 60)}`);
    return out;
}
/** Dage med åbent et antal måneder frem, også i dag: åbning og lukning i minutter fra midnat */
export function openDays(months = 3, now = new Date()) {
    const t = dkNow(now);
    const out = [];
    const endT = Date.UTC(t.y, t.m - 1 + months, t.d);
    for (let i = 0;; i++) {
        const x = addDays(t.y, t.m, t.d, i);
        if (Date.UTC(x.y, x.m - 1, x.d) > endT)
            break;
        const i2 = dayInfo(x.y, x.m, x.d);
        if (i2.hours)
            out.push({ d: i2.date, a: toMin(i2.hours.opens), l: toMin(i2.hours.closes) });
    }
    return out;
}
/** Dage, der kan bookes, hvis de ledige tider ikke kan hentes: fra i morgen og et antal måneder frem */
export function bookableDays(months = 3, now = new Date()) {
    const t = dkNow(now);
    const out = [];
    const endT = Date.UTC(t.y, t.m - 1 + months, t.d);
    for (let i = 1;; i++) {
        const x = addDays(t.y, t.m, t.d, i);
        if (Date.UTC(x.y, x.m - 1, x.d) > endT)
            break;
        if (meetingSlots(x.y, x.m, x.d).length)
            out.push({ ...x, date: isoDate(x.y, x.m, x.d) });
    }
    return out;
}
export const fmtTime = (t, en = false) => (en ? t : t.replace(":", "."));
const DA_DAYS = ["søndag", "mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag"];
const DA_MONTHS = ["januar", "februar", "marts", "april", "maj", "juni", "juli", "august", "september", "oktober", "november", "december"];
/** Dato som "Torsdag 24. december" (dansk: måned med lille, ugedag med stort først i teksten, cap=false midt i en sætning)
    eller "Thursday 24 December" (engelsk). ISO-dato ÅÅÅÅ-MM-DD */
export function fmtDate(iso, en = false, opts = {}) {
    const [y, m, d] = iso.split("-").map(Number);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    if (en)
        return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", ...(opts.year ? { year: "numeric" } : {}), timeZone: "UTC" }).replace(",", "");
    const wd = opts.cap === false ? DA_DAYS[dow] : DA_DAYS[dow][0].toUpperCase() + DA_DAYS[dow].slice(1);
    return `${wd} ${d}. ${DA_MONTHS[m - 1]}${opts.year ? ` ${y}` : ""}`;
}
/** "kl. 10.00" / "10:00" med hårdt mellemrum, så det aldrig deles over to linjer */
export const fmtKl = (t, en = false) => (en ? t : `kl.\u00A0${fmtTime(t)}`);
