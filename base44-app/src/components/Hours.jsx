"use client";
import { useEffect, useState } from "react";
import { WEEKLY, WEEKLY_GROUPS, dkNow, dayInfo, fmtTime, upcomingSpecial } from "@/data/hours";
/** Åbningstider med dagens række fremhævet. Styres af src/data/hours.ts */
export default function Hours({ en = false }) {
    const [dow, setDow] = useState(null);
    useEffect(() => { const t = dkNow(); setDow(dayInfo(t.y, t.m, t.d).dow); }, []);
    return (<table className="hours">
      <caption className="sr-only">{en ? "Opening hours" : "Åbningstider"}</caption>
      <tbody>
        {WEEKLY_GROUPS.map((g) => {
            const h = WEEKLY[g.days[0]];
            return (<tr key={g.da} className={dow != null && g.days.includes(dow) ? "is-today" : ""}>
              <th scope="row">{en ? g.en : g.da}</th><td>{fmtTime(h.opens, en)}–{fmtTime(h.closes, en)}</td>
            </tr>);
        })}
        <tr className={dow === 0 ? "is-today" : ""}><th scope="row">{en ? "Sunday" : "Søndag"}</th><td>{en ? "Closed" : "Lukket"}</td></tr>
      </tbody>
    </table>);
}
/** Kommende særlige åbningstider og lukkedage. Vises kun, når der er nogen inden for de næste 45 dage */
export function SpecialHours({ en = false, days = 45, className = "" }) {
    const [list, setList] = useState(null);
    useEffect(() => { setList(upcomingSpecial(days)); }, [days]);
    if (!list || !list.length)
        return null;
    const fmtDate = (d) => {
        const [y, m, dd] = d.date.split("-").map(Number);
        return new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString(en ? "en-GB" : "da-DK", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
    };
    return (<div className={`special-hours ${className}`}>
      <h3 className="special-hours__h">{en ? "Special opening hours" : "Særlige åbningstider"}</h3>
      <ul>
        {list.map((d) => (<li key={d.date}>
            <span className="special-hours__day">{fmtDate(d)}{d.special ? <small> · {en ? d.special.en : d.special.da}</small> : null}</span>
            <span className="special-hours__time">{d.hours ? `${fmtTime(d.hours.opens, en)}–${fmtTime(d.hours.closes, en)}` : en ? "Closed" : "Lukket"}</span>
          </li>))}
      </ul>
    </div>);
}
