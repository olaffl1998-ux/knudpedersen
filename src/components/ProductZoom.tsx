"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BIG_IMAGES } from "@/data/bigImages";

/** Skarpt billede til forstørrelsesglasset. Billeder fra admin har bredden i navnet */
const bigOf = (src: string) => { const w = src.match(/\/lager\/[^/]+_m_(\d+)\./); return BIG_IMAGES[src] ?? (w && +w[1] >= 1600 ? src.replace("_m_", "_z_") : undefined); };

const LENS = 220;
const POWER = 2.5;

/**
 * Forstørrelse af produktbilledet (lægges oven på billedet i .pdp__media):
 *  - computer: rundt forstørrelsesglas med guldkant, kun når der findes et skarpt billede på mindst 1.600 px (data/bigImages.ts)
 *  - mobil: fuld skærm, knib for at zoome, dobbelttryk zoomer ind og ud
 *  - tastatur: knappen åbner samme vindue. Pil og +/- virker, Esc lukker
 * Det store billede hentes først, når zoom bruges.
 */
export default function ProductZoom({ src, alt, en }: { src: string; alt: string; en: boolean }) {
  const [open, setOpen] = useState(false);
  const big = bigOf(src);
  return (
    <>
      {big && <Loupe key={src} src={src} big={big} onOpen={() => setOpen(true)} />}
      <button type="button" className="pdp__zoom" onClick={() => setOpen(true)} aria-label={en ? "Enlarge the image" : "Forstør billedet"}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6" stroke="currentColor" strokeWidth="1.5" /></svg>
      </button>
      {/* Uden for .pdp__media, så billedets egne regler dér ikke rammer det store billede */}
      {open && createPortal(<Dialog src={src} big={big} alt={alt} en={en} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function Loupe({ src, big, onOpen }: { src: string; big: string; onOpen: () => void }) {
  const box = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);
  const [s, setS] = useState<{ x: number; y: number; bx: number; by: number; w: number; h: number } | null>(null);
  const asked = useRef(false);
  const move = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    if (!asked.current) { asked.current = true; const i = new Image(); i.onload = () => setReady(true); i.src = big; }
    const media = box.current!.parentElement!, m = media.getBoundingClientRect();
    const img = Array.from(media.querySelectorAll("img")).find((i) => i.getAttribute("src") === src);
    if (!img?.naturalWidth) return;
    // Billedets synlige flade: object-fit: contain inden for indrykningen
    const r = img.getBoundingClientRect(), c = getComputedStyle(img), px = parseFloat(c.paddingLeft), py = parseFloat(c.paddingTop);
    const iw = r.width - 2 * px, ih = r.height - 2 * py, k = Math.min(iw / img.naturalWidth, ih / img.naturalHeight);
    const w = img.naturalWidth * k, h = img.naturalHeight * k, x0 = r.left + px + (iw - w) / 2, y0 = r.top + py + (ih - h) / 2;
    const ix = e.clientX - x0, iy = e.clientY - y0;
    if (ix < 0 || iy < 0 || ix > w || iy > h) { setS(null); return; }
    setS({ x: e.clientX - m.left, y: e.clientY - m.top, bx: LENS / 2 - ix * POWER, by: LENS / 2 - iy * POWER, w: w * POWER, h: h * POWER });
  };
  return (
    <span ref={box} className="loupe" aria-hidden="true" onPointerMove={move} onPointerLeave={() => setS(null)} onClick={onOpen}>
      {ready && s && <span className="loupe__g" style={{ width: LENS, height: LENS, left: s.x - LENS / 2, top: s.y - LENS / 2, backgroundImage: `url("${big}")`, backgroundSize: `${s.w}px ${s.h}px`, backgroundPosition: `${s.bx}px ${s.by}px` }} />}
    </span>
  );
}

type View = { k: number; x: number; y: number };
const REST: View = { k: 1, x: 0, y: 0 };

function Dialog({ src, big, alt, en, onClose }: { src: string; big?: string; alt: string; en: boolean; onClose: () => void }) {
  const T = (da: string, e: string) => (en ? e : da);
  const ref = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [v, setV] = useState<View>(REST);
  const [sharp, setSharp] = useState(false);
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef<{ v: View; d: number; cx: number; cy: number; moved: boolean }>({ v: REST, d: 0, cx: 0, cy: 0, moved: false });
  const max = big ? 5 : 3;
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    if (big) { const i = new Image(); i.onload = () => setSharp(true); i.src = big; }
  }, [big]);

  const fit = (n: View): View => {
    const r = stage.current!.getBoundingClientRect(), k = Math.max(1, Math.min(max, n.k));
    const mx = ((k - 1) * r.width) / 2, my = ((k - 1) * r.height) / 2;
    return { k, x: Math.max(-mx, Math.min(mx, n.x)), y: Math.max(-my, Math.min(my, n.y)) };
  };
  /** Zoomer omkring et punkt (målt fra midten), så det, man peger på, bliver stående */
  const at = (o: View, k: number, px: number, py: number, dx = 0, dy = 0) => { const q = Math.max(1, Math.min(max, k)) / o.k; return fit({ k: o.k * q, x: px - (px - o.x) * q + dx, y: py - (py - o.y) * q + dy }); };
  const mid = (x: number, y: number) => { const r = stage.current!.getBoundingClientRect(); return [x - r.left - r.width / 2, y - r.top - r.height / 2] as const; };
  const begin = (cur: View) => {
    const [a, b] = [...pts.current.values()];
    start.current = { v: cur, d: b ? Math.hypot(a.x - b.x, a.y - b.y) : 0, cx: b ? (a.x + b.x) / 2 : a?.x ?? 0, cy: b ? (a.y + b.y) / 2 : a?.y ?? 0, moved: start.current.moved };
  };
  const down = (e: React.PointerEvent) => {
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* fingeren er allerede løftet */ }
    if (!pts.current.size) start.current.moved = false;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    begin(v);
  };
  const move = (e: React.PointerEvent) => {
    if (!pts.current.has(e.pointerId)) return;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const s = start.current, [a, b] = [...pts.current.values()];
    const cx = b ? (a.x + b.x) / 2 : a.x, cy = b ? (a.y + b.y) / 2 : a.y;
    if (b || Math.hypot(cx - s.cx, cy - s.cy) > 6) s.moved = true;
    if (b && s.d) { const [px, py] = mid(s.cx, s.cy); setV(at(s.v, (s.v.k * Math.hypot(a.x - b.x, a.y - b.y)) / s.d, px, py, cx - s.cx, cy - s.cy)); }
    else if (s.v.k > 1) setV(fit({ k: s.v.k, x: s.v.x + cx - s.cx, y: s.v.y + cy - s.cy }));
  };
  const last = useRef(0);
  const up = (e: React.PointerEvent) => {
    if (!pts.current.delete(e.pointerId)) return;
    const tap = !pts.current.size && !start.current.moved && e.type === "pointerup";
    if (tap) {
      // Mus: ét klik zoomer ind og ud. Finger: dobbelttryk
      const now = Date.now(), go = e.pointerType === "mouse" || now - last.current < 320;
      last.current = go ? 0 : now;
      if (go) { const [px, py] = mid(e.clientX, e.clientY); setV(v.k > 1 ? REST : at(v, POWER, px, py)); }
    }
    begin(v);
  };
  const key = (e: React.KeyboardEvent) => {
    const step = 80, m: Record<string, () => View> = {
      "+": () => at(v, v.k + 0.5, 0, 0), "=": () => at(v, v.k + 0.5, 0, 0), "-": () => at(v, v.k - 0.5, 0, 0), "0": () => REST,
      ArrowLeft: () => fit({ ...v, x: v.x + step }), ArrowRight: () => fit({ ...v, x: v.x - step }), ArrowUp: () => fit({ ...v, y: v.y + step }), ArrowDown: () => fit({ ...v, y: v.y - step }),
    };
    if (m[e.key]) { e.preventDefault(); setV(m[e.key]()); }
  };
  return (
    <dialog ref={ref} className="zoom" aria-label={alt} onClose={onClose} onKeyDown={key} onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      <button type="button" className="zoom__close" onClick={() => ref.current?.close()} aria-label={T("Luk", "Close")}>×</button>
      <div ref={stage} className={`zoom__stage${v.k > 1 ? " is-z" : ""}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={sharp && big ? big : src} alt={alt} draggable={false} style={{ transform: `translate(${v.x}px, ${v.y}px) scale(${v.k})` }} />
      </div>
      <div className="zoom__bar">
        <button type="button" onClick={() => setV(at(v, v.k - 0.5, 0, 0))} disabled={v.k <= 1} aria-label={T("Zoom ud", "Zoom out")}>−</button>
        <p className="zoom__hint"><span className="zoom__m">{T("Klik på billedet for at zoome ind og ud.", "Click the image to zoom in and out.")}</span><span className="zoom__f">{T("Knib for at zoome.", "Pinch to zoom.")}</span></p>
        <button type="button" onClick={() => setV(at(v, v.k + 0.5, 0, 0))} disabled={v.k >= max} aria-label={T("Zoom ind", "Zoom in")}>+</button>
      </div>
    </dialog>
  );
}
