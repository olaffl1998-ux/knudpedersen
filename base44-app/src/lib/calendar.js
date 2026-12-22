import { business } from "@/lib/site";
const p2 = (n) => String(n).padStart(2, "0");
const hm = (t) => { const [h, m] = t.replace(".", ":").split(":").map(Number); return { h, m }; };
/** Start, eller slut, når der lægges minutter til */
const stamp = (v, plus = 0) => { const { h, m } = hm(v.time); const t = h * 60 + m + plus; return `${v.date.replace(/-/g, "")}T${p2(Math.floor(t / 60))}${p2(t % 60)}00`; };
const min = (v) => v.minutes || 60;
const place = `${business.legalName}, ${business.street}, ${business.postalCode} ${business.city}`;
export function visitTitle(v) {
    const t = v.en ? `Appointment at ${business.name}` : `Møde hos ${business.name}`;
    return `${v.confirmed ? "" : v.en ? "Provisional: " : "Foreløbig: "}${t}${v.what ? ` (${v.what})` : ""}`;
}
const details = (v) => {
    const s = v.confirmed ? (v.en ? "The time is confirmed." : "Tiden er bekræftet.") : v.en ? "The time is not confirmed yet. We will confirm it." : "Tiden er ikke bekræftet endnu. Vi bekræfter den.";
    return `${s} ${v.en ? "Phone: +45" : "Telefon:"} ${business.phone}`;
};
const esc = (t) => t.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");
/** Linjer over 75 tegn skal deles i en .ics-fil */
const fold = (l) => l.match(/.{1,60}/gu).join("\r\n ");
export function visitIcs(v) {
    return [
        "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Knud Pedersen//Booking//DA", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
        "BEGIN:VTIMEZONE", "TZID:Europe/Copenhagen",
        "BEGIN:STANDARD", "DTSTART:19961027T030000", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD",
        "BEGIN:DAYLIGHT", "DTSTART:19810329T020000", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT", "END:VTIMEZONE",
        "BEGIN:VEVENT", `UID:${v.id}@knudpedersen.dk`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
        `SEQUENCE:${Math.floor(Date.now() / 60000) % 1000000000}`,
        `DTSTART;TZID=Europe/Copenhagen:${stamp(v)}`, `DTEND;TZID=Europe/Copenhagen:${stamp(v, min(v))}`,
        `STATUS:${v.confirmed ? "CONFIRMED" : "TENTATIVE"}`, `SUMMARY:${esc(visitTitle(v))}`, `LOCATION:${esc(place)}`, `DESCRIPTION:${esc(details(v))}`,
        "END:VEVENT", "END:VCALENDAR", "",
    ].map((l) => (l ? fold(l) : l)).join("\r\n");
}
export const googleCalendar = (v) => `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: visitTitle(v), dates: `${stamp(v)}/${stamp(v, min(v))}`, ctz: "Europe/Copenhagen", details: details(v), location: place })}`;
export const directions = `https://www.google.com/maps/dir/?${new URLSearchParams({ api: "1", destination: place })}`;
