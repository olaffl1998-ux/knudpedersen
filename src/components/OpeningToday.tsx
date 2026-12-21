"use client";

import { useEffect, useState } from "react";
import { addDays, dayInfo, dkNow, fmtTime, toMin } from "@/data/hours";

const DA = ["søndag", "mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag"];
const EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Åbent nu / lukket ud fra dansk tid (Europe/Copenhagen) og src/data/hours.ts, inkl. lukkedage */
export function openStatus(now = new Date(), en = false): { open: boolean; text: string } {
  const t = dkNow(now);
  const today = dayInfo(t.y, t.m, t.d);
  const o = today.hours;
  if (today.ask) return { open: false, text: en ? "Today's hours: contact the store" : "Åbningstid i dag: kontakt butikken" };
  if (o && t.mins >= toMin(o.opens) && t.mins < toMin(o.closes)) {
    return { open: true, text: en ? `Open now · closes at ${fmtTime(o.closes, en)}` : `Åbent nu · lukker kl. ${fmtTime(o.closes, en)}` };
  }
  if (o && t.mins < toMin(o.opens)) return { open: false, text: en ? `Closed · opens today at ${fmtTime(o.opens, en)}` : `Lukket · åbner i dag kl. ${fmtTime(o.opens, en)}` };
  for (let i = 1; i <= 14; i++) {
    const x = addDays(t.y, t.m, t.d, i);
    const n = dayInfo(x.y, x.m, x.d);
    if (n.ask) return { open: false, text: en ? "Closed · contact the store for opening hours" : "Lukket · kontakt butikken om åbningstid" };
    if (!n.hours) continue;
    const when = i === 1 ? (en ? "tomorrow" : "i morgen") : (en ? EN[n.dow] : DA[n.dow]) + (i > 6 ? ` ${x.d}/${x.m}` : "");
    return { open: false, text: en ? `Closed · opens ${when} at ${fmtTime(n.hours.opens, en)}` : `Lukket · åbner ${when} kl. ${fmtTime(n.hours.opens, en)}` };
  }
  return { open: false, text: en ? "Closed" : "Lukket" };
}

/** Kort tekst til topbjælken */
export function todayText(now = new Date()) { return openStatus(now).text; }

/** Lille mærke med grøn/grå prik. Beregnes i browseren, så det altid passer. */
export function OpenNow({ en = false, className = "" }: { en?: boolean; className?: string }) {
  const [s, setS] = useState<{ open: boolean; text: string } | null>(null);
  useEffect(() => {
    const tick = () => setS(openStatus(new Date(), en));
    tick();
    const t = setInterval(tick, 60_000);
    return () => clearInterval(t);
  }, [en]);
  return (
    <span className={`open-now ${s ? (s.open ? "is-open" : "is-closed") : ""} ${className}`} suppressHydrationWarning>
      <i aria-hidden="true" />{s ? s.text : en ? "See opening hours" : "Se åbningstider"}
    </span>
  );
}

export function OpeningToday() { return <OpenNow />; }
