"use client";

import { useEffect, useMemo, useState } from "react";
import ModelCard from "./ModelCard";
import { CompareBar } from "./Compare";
import type { Model } from "@/data/catalog";
import { useEn } from "@/lib/useEn";
import { byPrice } from "@/lib/site";
import { tr } from "@/lib/i18n";

export type Item = { m: Model; brandName: string; gender: string; size: string | null; material: string; movement: string; dial: string; band: string; order: number };
type Facet = "maerke" | "koen" | "materiale" | "stoerrelse" | "urskive" | "urvaerk" | "pris";
const FACETS: { key: Facet; label: string; en: string; get: (i: Item) => string | null }[] = [
  { key: "maerke", label: "Mærke", en: "Brand", get: (i) => i.brandName },
  { key: "koen", label: "Køn", en: "Gender", get: (i) => i.gender },
  { key: "materiale", label: "Materiale", en: "Material", get: (i) => i.material || null },
  { key: "stoerrelse", label: "Størrelse", en: "Size", get: (i) => i.size },
  { key: "urskive", label: "Farve på urskiven", en: "Dial colour", get: (i) => i.dial || null },
  { key: "urvaerk", label: "Urværk", en: "Movement", get: (i) => i.movement || null },
  { key: "pris", label: "Pris", en: "Price", get: (i) => i.band },
];
const SORTS = [
  { key: "anbefalet", label: "Anbefalet", en: "Recommended" },
  { key: "nyeste", label: "Nyeste", en: "Newest" },
  { key: "pris-stigende", label: "Pris, lav til høj", en: "Price, low to high" },
  { key: "pris-faldende", label: "Pris, høj til lav", en: "Price, high to low" },
];

/** "Anbefalet": blander mærkerne, så højst to ure fra samme mærke står efter hinanden, når det er muligt */
export function mixBrands<T extends { m: Model }>(list: T[]): T[] {
  // Mærkerne på skift (i den oprindelige rækkefølge inden for hvert mærke)
  const groups = new Map<string, T[]>();
  for (const x of list) { const g = groups.get(x.m.brand); if (g) g.push(x); else groups.set(x.m.brand, [x]); }
  const queues = Array.from(groups.values());
  const out: T[] = [];
  while (out.length < list.length) for (const q of queues) if (q.length) out.push(q.shift()!);
  return out;
}
const slug = (s: string) => s.toLowerCase().replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa").replace(/[^a-z0-9]+/g, "-");
const PAGE = 24;

export default function Catalog({ items, bandOrder }: { items: Item[]; bandOrder: string[] }) {
  const [sel, setSel] = useState<Record<Facet, string[]>>({ maerke: [], koen: [], materiale: [], stoerrelse: [], urskive: [], urvaerk: [], pris: [] });
  const [sort, setSort] = useState("anbefalet");
  const [n, setN] = useState(PAGE);
  const [open, setOpen] = useState(false);
  const en = useEn();
  const T = (da: string, e: string) => (en ? e : da);

  // Læs filtre fra adressen (fx /ure?koen=dame&maerke=omega)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const next = { ...sel };
    for (const f of FACETS) {
      const vals = q.get(f.key)?.split(",") ?? [];
      const all = Array.from(new Set(items.map(f.get).filter(Boolean))) as string[];
      next[f.key] = all.filter((v) => vals.includes(slug(v)));
    }
    setSel(next);
    if (q.get("sortering")) setSort(q.get("sortering")!);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const q = new URLSearchParams();
    for (const f of FACETS) if (sel[f.key].length) q.set(f.key, sel[f.key].map(slug).join(","));
    if (sort !== "anbefalet") q.set("sortering", sort);
    const s = q.toString();
    window.history.replaceState(window.history.state, "", s ? `?${s}` : window.location.pathname);
    window.dispatchEvent(new Event("kp-url"));
    setN(PAGE);
  }, [sel, sort]);

  const match = (i: Item, skip?: Facet) => FACETS.every((f) => f.key === skip || !sel[f.key].length || sel[f.key].includes(f.get(i) ?? ""));
  const list = useMemo(() => {
    const l = items.filter((i) => match(i));
    if (sort === "pris-stigende") l.sort((a, b) => byPrice(1)(a.m, b.m));
    if (sort === "pris-faldende") l.sort((a, b) => byPrice(-1)(a.m, b.m));
    if (sort === "nyeste") l.sort((a, b) => (b.m.oldId ?? 1e9 + b.order) - (a.m.oldId ?? 1e9 + a.order));
    if (sort === "anbefalet") return mixBrands(l);
    return l;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, sel, sort]);

  const toggle = (f: Facet, v: string) => setSel((s) => ({ ...s, [f]: s[f].includes(v) ? s[f].filter((x) => x !== v) : [...s[f], v] }));
  const active = FACETS.flatMap((f) => sel[f.key].map((v) => ({ f: f.key, v })));

  return (
    <div className="catalog">
      <aside className={`filters${open ? " is-open" : ""}`} aria-label={T("Filtre", "Filters")}>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <h2 className="label" style={{ margin: 0 }}>{T("Filtrér", "Filter")}</h2>
          {open && <button type="button" className="btn btn--sm" onClick={() => setOpen(false)}>{T(`Vis ${list.length} ure`, `Show ${list.length} watches`)}</button>}
        </div>
        {FACETS.map((f) => {
          let values = Array.from(new Set(items.map(f.get).filter(Boolean))) as string[];
          values = f.key === "pris" ? bandOrder.filter((b) => values.includes(b)) : values.sort((a, b) => tr(a, en).localeCompare(tr(b, en), en ? "en" : "da"));
          // Et filter med kun én mulighed (fx mærket på en mærkeside) hjælper ingen
          if (values.length < 2 && !sel[f.key].length) return null;
          return (
            <details key={f.key} open={f.key === "maerke" || f.key === "koen" || sel[f.key].length > 0}>
              <summary>{en ? f.en : f.label}</summary>
              {values.map((v) => {
                const c = items.filter((i) => match(i, f.key) && f.get(i) === v).length;
                return (
                  <label key={v}>
                    <input type="checkbox" checked={sel[f.key].includes(v)} onChange={() => toggle(f.key, v)} disabled={!c && !sel[f.key].includes(v)} />
                    {f.key === "urskive" && <i className={`dial-sw dial-sw--${slug(v)}`} aria-hidden="true" />}{tr(v, en)}<span className="count">{c}</span>
                  </label>
                );
              })}
            </details>
          );
        })}
      </aside>
      <div>
        <div className="toolbar">
          <p className="muted" style={{ margin: 0 }} aria-live="polite">{list.length} {T("ure", list.length === 1 ? "watch" : "watches")}</p>
          <div className="btn-row" style={{ alignItems: "center" }}>
            <button type="button" className="btn btn--outline btn--sm filter-toggle" onClick={() => setOpen(true)}>{T("Filtrér", "Filter")}</button>
            <label className="sr-only" htmlFor="sortering">{T("Sortering", "Sort by")}</label>
            <select id="sortering" value={sort} onChange={(e) => setSort(e.target.value)}>
              {SORTS.map((s) => <option key={s.key} value={s.key}>{en ? s.en : s.label}</option>)}
            </select>
          </div>
        </div>
        {active.length > 0 && (
          <div className="chips" style={{ marginBottom: 32 }}>
            {active.map((a) => <button key={a.f + a.v} type="button" className="chip chip-x" onClick={() => toggle(a.f, a.v)} aria-label={T(`Fjern filter ${a.v}`, `Remove filter ${tr(a.v, true)}`)}>{tr(a.v, en)}</button>)}
            <button type="button" className="linklike" onClick={() => setSel({ maerke: [], koen: [], materiale: [], stoerrelse: [], urskive: [], urvaerk: [], pris: [] })}>{T("Ryd alle", "Clear all")}</button>
          </div>
        )}
        {list.length ? (
          <ul className="cards" style={{ gridTemplateColumns: undefined }}>
            {list.slice(0, n).map((i, k) => <li key={i.m.brand + i.m.slug}><ModelCard model={i.m} eager={k < 8} /></li>)}
          </ul>
        ) : (
          <div className="empty"><p>{T("Ingen ure matcher dine filtre.", "No watches match your filters.")}</p></div>
        )}
        {n < list.length && (
          <p className="center" style={{ marginTop: 48 }}>
            <button type="button" className="btn btn--outline" onClick={() => setN(n + PAGE)}>{T("Vis flere ure", "Show more watches")}</button>
            <span className="muted" style={{ display: "block", marginTop: 12, fontSize: 14 }}>{T(`Viser ${n} af ${list.length}`, `Showing ${n} of ${list.length}`)}</span>
          </p>
        )}
      </div>
      <CompareBar />
    </div>
  );
}
