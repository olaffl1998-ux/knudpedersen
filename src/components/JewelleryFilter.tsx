"use client";

import { useEffect, useMemo, useState } from "react";
import PieceCard from "./PieceCard";
import { useEn } from "@/lib/useEn";
import { tr } from "@/lib/i18n";
import { jewelleryBrandList, pieceTypes, type Piece } from "@/data/jewellery";

type Key = "maerke" | "type" | "materiale";
const brandName = (s: string) => jewelleryBrandList.find((b) => b.slug === s)?.name ?? s;
const metals = (p: Piece) => (p.metal ? p.metal.split(", ") : []);
const slug = (v: string) => v.toLowerCase().replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa").replace(/[^a-z0-9]+/g, "-");

/** Filtre på mærke, type og materiale. En filtergruppe vises kun, når der er mindst to værdier i data.
    Uden aktive filtre vises siden som før (children); med filtre vises de matchende smykker samlet. */
export default function JewelleryFilter({ pieces, children }: { pieces: Piece[]; children: React.ReactNode }) {
  const en = useEn();
  const T = (da: string, e: string) => (en ? e : da);
  const facets = useMemo(() => {
    const vals = (get: (p: Piece) => string[]) => Array.from(new Set(pieces.flatMap(get)));
    const all: { key: Key; label: string; values: string[]; get: (p: Piece) => string[]; show: (v: string) => string }[] = [
      { key: "maerke", label: T("Mærke", "Brand"), values: vals((p) => [p.brand]).sort((a, b) => brandName(a).localeCompare(brandName(b))), get: (p) => [p.brand], show: brandName },
      { key: "type", label: T("Type", "Type"), values: pieceTypes.filter((t) => t !== "Andet" && pieces.some((p) => p.type === t)), get: (p) => [p.type], show: (v) => tr(v, en) },
      { key: "materiale", label: T("Materiale", "Material"), values: vals(metals).sort((a, b) => a.localeCompare(b, "da")), get: metals, show: (v) => tr(v, en) },
    ];
    return all.filter((f) => f.values.length > 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pieces, en]);
  const empty = { maerke: [], type: [], materiale: [] } as Record<Key, string[]>;
  const [sel, setSel] = useState<Record<Key, string[]>>(empty);

  // Læs filtre fra adressen (så de kan deles og overlever sprogskift)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search), next = { ...empty };
    for (const f of facets) { const want = (q.get(f.key) || "").split(",").filter(Boolean); next[f.key] = f.values.filter((v) => want.includes(slug(v))); }
    setSel(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facets]);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    for (const f of ["maerke", "type", "materiale"] as Key[]) { if (sel[f].length) q.set(f, sel[f].map(slug).join(",")); else q.delete(f); }
    const url = `${window.location.pathname}${q.toString() ? `?${q}` : ""}${window.location.hash}`;
    if (url !== window.location.pathname + window.location.search + window.location.hash) { window.history.replaceState(window.history.state, "", url); window.dispatchEvent(new Event("kp-url")); }
  }, [sel]);

  if (!facets.length) return <>{children}</>;
  const match = (p: Piece, skip?: Key) => facets.every((f) => f.key === skip || !sel[f.key].length || f.get(p).some((v) => sel[f.key].includes(v)));
  const list = pieces.filter((p) => match(p));
  const active = facets.some((f) => sel[f.key].length);
  const toggle = (k: Key, v: string) => setSel((s) => ({ ...s, [k]: s[k].includes(v) ? s[k].filter((x) => x !== v) : [...s[k], v] }));

  return (
    <>
      <div className="jf" role="group" aria-label={T("Filtrér smykkerne", "Filter the jewellery")}>
        {facets.map((f) => (
          <fieldset key={f.key} className="jf__group">
            <legend>{f.label}</legend>
            <div className="chips">
              {f.values.map((v) => {
                const n = pieces.filter((p) => match(p, f.key) && f.get(p).includes(v)).length;
                const on = sel[f.key].includes(v);
                return <button key={v} type="button" className="chip" aria-pressed={on} disabled={!n && !on} onClick={() => toggle(f.key, v)}>{f.show(v)} <span className="count">{n}</span></button>;
              })}
            </div>
          </fieldset>
        ))}
        <p className="jf__count" aria-live="polite">
          {active ? T(`${list.length} ${list.length === 1 ? "smykke" : "smykker"}`, `${list.length} ${list.length === 1 ? "piece" : "pieces"}`) : ""}
          {active && <button type="button" className="linklike" onClick={() => setSel(empty)}>{T("Ryd filtre", "Clear filters")}</button>}
        </p>
      </div>
      {active
        ? (list.length ? <ul className="cards">{list.map((p) => <li key={p.brand + p.slug}><PieceCard piece={p} /></li>)}</ul>
          : <p className="muted">{T("Ingen smykker matcher filtrene.", "No pieces match the filters.")}</p>)
        : children}
    </>
  );
}
