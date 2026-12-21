"use client";
import Link from "@/lib/next/link";
import { useEffect, useState } from "react";
import { useEn } from "@/lib/useEn";
/** Sammenlign op til 3 ure. Gemmes i browseren (kun model-nøgler). Rolex er ikke med (Rolex' egne regler). */
const KEY = "kp-compare-v1";
const EVT = "kp-compare";
export const COMPARE_MAX = 3;
export function readCompare() {
    try {
        return JSON.parse(localStorage.getItem(KEY) || "[]");
    }
    catch {
        return [];
    }
}
export function writeCompare(ids) {
    try {
        localStorage.setItem(KEY, JSON.stringify(ids.slice(0, COMPARE_MAX)));
    }
    catch { /* ignoreres */ }
    window.dispatchEvent(new Event(EVT));
}
export function useCompare() {
    const [ids, setIds] = useState([]);
    useEffect(() => {
        const sync = () => setIds(readCompare());
        sync();
        window.addEventListener(EVT, sync);
        window.addEventListener("storage", sync);
        return () => { window.removeEventListener(EVT, sync); window.removeEventListener("storage", sync); };
    }, []);
    const toggle = (id) => {
        const cur = readCompare();
        if (cur.includes(id))
            return writeCompare(cur.filter((x) => x !== id));
        writeCompare([...cur, id].slice(-COMPARE_MAX));
    };
    return { ids, toggle, has: (id) => ids.includes(id), clear: () => writeCompare([]) };
}
export function CompareButton({ id, label, big = false }) {
    const { has, toggle } = useCompare();
    const en = useEn();
    const on = has(id);
    return (<button type="button" className={`cmp-btn${big ? " cmp-btn--big" : ""}`} aria-pressed={on} aria-label={en ? (on ? `Remove ${label} from comparison` : `Compare ${label}`) : on ? `Fjern ${label} fra sammenligning` : `Sammenlign ${label}`} onClick={() => toggle(id)}>
      <svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="4" width="6" height="12" rx="1"/><rect x="11.5" y="4" width="6" height="12" rx="1"/></svg>
      <span>{en ? (on ? "Selected" : "Compare") : on ? "Valgt" : "Sammenlign"}</span>
    </button>);
}
/** Bjælke i bunden, når man har valgt ure til sammenligning */
export function CompareBar() {
    const { ids, clear } = useCompare();
    const en = useEn();
    if (!ids.length)
        return null;
    const now = en ? "Compare now" : "Sammenlign nu";
    return (<div className="cmp-bar" role="region" aria-label={en ? "Compare watches" : "Sammenlign ure"}>
      <span>{en ? <><strong>{ids.length}</strong> of {COMPARE_MAX} watches selected{ids.length < 2 ? ". Choose at least one more" : ""}</> : <><strong>{ids.length}</strong> af {COMPARE_MAX} ure valgt{ids.length < 2 ? ". Vælg mindst ét mere" : ""}</>}</span>
      <span className="cmp-bar__btns">
        <button type="button" className="linklike" onClick={clear}>{en ? "Clear" : "Ryd"}</button>
        {ids.length >= 2 ? <Link className="btn btn--sm" href={en ? "/en/compare" : "/sammenlign"}>{now}</Link> : <span className="btn btn--sm is-disabled" aria-disabled="true">{now}</span>}
      </span>
    </div>);
}
/** Ikon i toppen. Vises kun, når der er valgt ure til sammenligning */
export function CompareLink() {
    const { ids } = useCompare();
    const en = useEn();
    if (!ids.length)
        return null;
    return <Link className="icon-btn hide-m cmp-head" href={en ? "/en/compare" : "/sammenlign"} aria-label={en ? `Compare ${ids.length} watches` : `Sammenlign ${ids.length} ure`} title={en ? "Compare watches" : "Sammenlign ure"}><CompareIcon /><span className="count">{ids.length}</span></Link>;
}
export const CompareIcon = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><rect x="3" y="5" width="7.5" height="14" rx="1.2"/><rect x="13.5" y="5" width="7.5" height="14" rx="1.2"/></svg>);
