"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { dayInfo, fmtDate } from "@/data/hours";

const p2 = (n: number) => String(n).padStart(2, "0");
export const isoOf = (y: number, m: number, d: number) => `${y}-${p2(m)}-${p2(d)}`;

/**
 * Månedskalender til booking. Kan bruges med tastatur som et datagitter:
 * piletaster flytter én dag eller én uge, Home/End går til ugens start/slut, Page Up/Down skifter måned, Enter/mellemrum vælger.
 * Kun datoer i `allowed` kan vælges (lukkedage og fortid er spærret).
 */
export function MonthCalendar({ allowed, value, onChange, en, labelledBy, invalid, describedBy }: {
  allowed: Set<string>; value?: string; onChange: (iso: string) => void; en?: boolean; labelledBy?: string; invalid?: boolean; describedBy?: string;
}) {
  const sorted = useMemo(() => Array.from(allowed).sort(), [allowed]);
  const first = sorted[0] ?? isoOf(new Date().getFullYear(), new Date().getMonth() + 1, 1);
  const last = sorted[sorted.length - 1] ?? first;
  const start = value && allowed.has(value) ? value : first;
  const [view, setView] = useState({ y: +start.slice(0, 4), m: +start.slice(5, 7) });
  const [focus, setFocus] = useState(start);
  const grid = useRef<HTMLTableElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (!moved.current) return;
    grid.current?.querySelector<HTMLButtonElement>(`[data-date="${focus}"]`)?.focus();
  }, [focus, view]);

  const loc = en ? "en-GB" : "da-DK";
  const title = new Date(view.y, view.m - 1, 1).toLocaleDateString(loc, { month: "long", year: "numeric" });
  const lead = (new Date(view.y, view.m - 1, 1).getDay() + 6) % 7; // mandag først
  const dim = new Date(view.y, view.m, 0).getDate();
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: dim }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  const wd = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i)); // 1. jan 2024 er en mandag
  const minM = first.slice(0, 7), maxM = last.slice(0, 7);
  const cur = `${view.y}-${p2(view.m)}`;
  // Dage med ubekræftet åbningstid (fx 31. december) i den viste måned
  const asks = Array.from({ length: dim }, (_, i) => i + 1).filter((d) => dayInfo(view.y, view.m, d).ask && isoOf(view.y, view.m, d) >= first).map((d) => isoOf(view.y, view.m, d));

  const go = (iso: string) => {
    if (iso < first.slice(0, 8) + "01" || iso > last) return;
    moved.current = true;
    setFocus(iso);
    setView({ y: +iso.slice(0, 4), m: +iso.slice(5, 7) });
  };
  const shift = (iso: string, days: number) => { const d = new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10) + days); return isoOf(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
  const shiftMonth = (iso: string, n: number) => {
    const y = +iso.slice(0, 4), m = +iso.slice(5, 7) - 1 + n;
    const d = new Date(y, m, 1); const max = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    return isoOf(d.getFullYear(), d.getMonth() + 1, Math.min(+iso.slice(8, 10), max));
  };
  const month = (n: number) => {
    const d = new Date(view.y, view.m - 1 + n, 1);
    const v = { y: d.getFullYear(), m: d.getMonth() + 1 };
    setView(v);
    const inMonth = sorted.find((x) => x.startsWith(`${v.y}-${p2(v.m)}`));
    setFocus(inMonth ?? isoOf(v.y, v.m, 1));
    moved.current = false;
  };
  const key = (e: React.KeyboardEvent, iso: string) => {
    const dow = (new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)).getDay() + 6) % 7;
    const map: Record<string, () => string> = {
      ArrowLeft: () => shift(iso, -1), ArrowRight: () => shift(iso, 1), ArrowUp: () => shift(iso, -7), ArrowDown: () => shift(iso, 7),
      Home: () => shift(iso, -dow), End: () => shift(iso, 6 - dow), PageUp: () => shiftMonth(iso, -1), PageDown: () => shiftMonth(iso, 1),
    };
    if (map[e.key]) { e.preventDefault(); go(map[e.key]()); }
  };

  return (
    <div className={`cal${invalid ? " is-invalid" : ""}`}>
      <div className="cal__head">
        <button type="button" className="cal__nav" onClick={() => month(-1)} disabled={cur <= minM} aria-label={en ? "Previous month" : "Forrige måned"}>‹</button>
        <h3 className="cal__title" aria-live="polite" id={`${labelledBy}-month`}>{title}</h3>
        <button type="button" className="cal__nav" onClick={() => month(1)} disabled={cur >= maxM} aria-label={en ? "Next month" : "Næste måned"}>›</button>
      </div>
      <table className="cal__grid" role="grid" id="cal-grid" ref={grid} tabIndex={-1} aria-labelledby={`${labelledBy} ${labelledBy}-month`} aria-describedby={describedBy}>
        <thead><tr>{wd.map((d) => <th key={d.getDay()} scope="col" abbr={d.toLocaleDateString(loc, { weekday: "long" })}>{d.toLocaleDateString(loc, { weekday: "short" }).replace(".", "").slice(0, 3)}</th>)}</tr></thead>
        <tbody>
          {weeks.map((w, i) => (
            <tr key={i}>
              {w.map((d, j) => {
                if (!d) return <td key={j} />;
                const iso = isoOf(view.y, view.m, d);
                const ok = allowed.has(iso);
                const sel = value === iso;
                const label = fmtDate(iso, en);
                const ask = !ok && dayInfo(view.y, view.m, d).ask;
                return (
                  <td key={j} role="gridcell" aria-selected={sel || undefined}>
                    <button type="button" data-date={iso} tabIndex={iso === focus ? 0 : -1}
                      className={`cal__day${sel ? " is-on" : ""}${ok ? "" : " is-off"}`}
                      aria-disabled={!ok || undefined} aria-pressed={sel}
                      aria-label={`${label}${ok ? "" : ask ? (en ? ", contact the store" : ", kontakt butikken") : en ? ", not available" : ", ikke muligt"}`}
                      title={ask ? (en ? "Contact the store" : "Kontakt butikken") : undefined}
                      onClick={() => { if (ok) { onChange(iso); setFocus(iso); } }}
                      onKeyDown={(e) => key(e, iso)}>{d}</button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {asks.length > 0 && <p className="cal__note">{asks.map((a) => `${fmtDate(a, en)}: ${en ? "contact the store" : "kontakt butikken"}.`).join(" ")}</p>}
      <p className="cal__help">{en ? "Use the arrow keys to move between days. Closed days cannot be chosen." : "Brug piletasterne til at flytte mellem dagene. Lukkedage kan ikke vælges."}</p>
    </div>
  );
}
