import { business } from "@/lib/site";

/** Kalender: .ics-fil og link til Google Kalender. Altid dansk tid (Europe/Copenhagen). Ubekræftede tider markeres som foreløbige */
export type Visit = { date: string; time: string; what: string; confirmed: boolean; en: boolean; id: string };

const p2 = (n: number) => String(n).padStart(2, "0");
const hm = (t: string) => { const [h, m] = t.replace(".", ":").split(":").map(Number); return { h, m }; };
/** Møder varer en time */
const stamp = (v: Visit, plus = 0) => { const { h, m } = hm(v.time); return `${v.date.replace(/-/g, "")}T${p2(h + plus)}${p2(m)}00`; };
const place = `${business.legalName}, ${business.street}, ${business.postalCode} ${business.city}`;

export function visitTitle(v: Visit) {
  const t = v.en ? `Appointment at ${business.name}` : `Møde hos ${business.name}`;
  return `${v.confirmed ? "" : v.en ? "Provisional: " : "Foreløbig: "}${t}${v.what ? ` (${v.what})` : ""}`;
}
const details = (v: Visit) => {
  const s = v.confirmed ? (v.en ? "The time is confirmed." : "Tiden er bekræftet.") : v.en ? "The time is not confirmed yet. We will confirm it." : "Tiden er ikke bekræftet endnu. Vi bekræfter den.";
  return `${s} ${v.en ? "Phone: +45" : "Telefon:"} ${business.phone}`;
};
const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");
/** Linjer over 75 tegn skal deles i en .ics-fil */
const fold = (l: string) => l.match(/.{1,60}/gu)!.join("\r\n ");

export function visitIcs(v: Visit) {
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Knud Pedersen//Booking//DA", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VTIMEZONE", "TZID:Europe/Copenhagen",
    "BEGIN:STANDARD", "DTSTART:19961027T030000", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD",
    "BEGIN:DAYLIGHT", "DTSTART:19810329T020000", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT", "END:VTIMEZONE",
    "BEGIN:VEVENT", `UID:${v.id}@knudpedersen.dk`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `SEQUENCE:${Math.floor(Date.now() / 60000) % 1000000000}`,
    `DTSTART;TZID=Europe/Copenhagen:${stamp(v)}`, `DTEND;TZID=Europe/Copenhagen:${stamp(v, 1)}`,
    `STATUS:${v.confirmed ? "CONFIRMED" : "TENTATIVE"}`, `SUMMARY:${esc(visitTitle(v))}`, `LOCATION:${esc(place)}`, `DESCRIPTION:${esc(details(v))}`,
    "END:VEVENT", "END:VCALENDAR", "",
  ].map((l) => (l ? fold(l) : l)).join("\r\n");
}
export const googleCalendar = (v: Visit) => `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: visitTitle(v), dates: `${stamp(v)}/${stamp(v, 1)}`, ctz: "Europe/Copenhagen", details: details(v), location: place })}`;
export const directions = `https://www.google.com/maps/dir/?${new URLSearchParams({ api: "1", destination: place })}`;
