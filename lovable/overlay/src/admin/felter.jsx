import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { MDR, UGEDAGE, fmtDate, idag, visDato, visTid } from "@/admin/navne";

/**
 * Dato- og tidsfelter på dansk. Browserens egne følger computerens sprog, så de kan vise 01/05/2027 og 5:30 PM.
 * Udadtil er værdierne de samme som før: 2027-01-05 og 17:30.
 */
const to = (n) => String(n).padStart(2, "0");
const gyldig = (y, m, d) => { const x = new Date(Date.UTC(y, m - 1, d)); return x.getUTCMonth() === m - 1 && x.getUTCDate() === d ? `${y}-${to(m)}-${to(d)}` : null; };
const plus = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);
/** 05.01.2027, 5/1-2027, 05012027 og 2027-01-05. "kort" godtager også 5.1.27, når man forlader feltet */
export function laesDato(s, kort) {
  const t = s.trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (m) return gyldig(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})[.\-/ ]+(\d{1,2})[.\-/ ]+(\d{4})$/.exec(t) || /^(\d{2})(\d{2})(\d{4})$/.exec(t);
  if (m) return gyldig(+m[3], +m[2], +m[1]);
  m = kort && (/^(\d{1,2})[.\-/ ]+(\d{1,2})[.\-/ ]+(\d{2})$/.exec(t) || /^(\d{2})(\d{2})(\d{2})$/.exec(t));
  return m ? gyldig(2000 + +m[3], +m[2], +m[1]) : null;
}
/** 17.30, 17:30 og 1730. "kort" godtager også 9 og 930, når man forlader feltet */
export function laesTid(s, kort) {
  const t = s.trim();
  const m = /^(\d{1,2})[.:](\d{2})$/.exec(t) || /^(\d{2})(\d{2})$/.exec(t) || (kort && (/^(\d)(\d{2})$/.exec(t) || /^(\d{1,2})$/.exec(t)));
  return m && +m[1] < 24 && +(m[2] || 0) < 60 ? `${to(m[1])}:${to(m[2] || 0)}` : null;
}

/** Lille flade under feltet. Den ligger øverst på siden, også i et vindue, og lukker med Esc eller et klik udenfor */
function Boble({ anker, onLuk, navn, className, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current, a = anker.current;
    if (!el || !a) return undefined;
    const lukket = (e) => e.newState === "closed" && onLuk();
    el.showPopover?.();
    const r = a.getBoundingClientRect(), h = el.offsetHeight, b = el.offsetWidth;
    const under = r.bottom + 4 + h <= window.innerHeight || r.top - 4 - h < 0;
    el.style.top = `${Math.max(8, under ? Math.min(r.bottom + 4, window.innerHeight - h - 8) : r.top - 4 - h)}px`;
    el.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - b - 8))}px`;
    (el.querySelector("[data-start]") ?? el.querySelector("button"))?.focus({ preventScroll: true });
    el.querySelector("[data-start]")?.scrollIntoView({ block: "nearest" });
    el.addEventListener("toggle", lukket);
    return () => el.removeEventListener("toggle", lukket);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={ref} popover="auto" role="dialog" aria-label={navn} className={`a-boble ${className}`}>{children}</div>;
}

/** Fælles for de to felter: man skriver frit, og værdien sendes videre, så snart den kan læses */
function useSkrivefelt({ value, onChange, laes, vis, fejltekst, behold }) {
  const [tekst, setTekst] = useState(() => vis(value));
  const [fejl, setFejl] = useState("");
  const sendt = useRef(value);
  // Ændres værdien udefra, fx med "Nulstil filtre", følger teksten med
  useEffect(() => { if (value !== sendt.current) { sendt.current = value; setTekst(vis(value)); setFejl(""); } }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const send = (v) => { if (v === sendt.current) return; sendt.current = v; onChange({ target: { value: v } }); };
  const skriv = (t) => { setTekst(t); setFejl(""); const v = laes(t); if (v && !fejltekst(v)) send(v); else if (!t.trim() && !behold) send(""); };
  const faerdig = () => {
    if (!tekst.trim()) { if (behold) setTekst(vis(value)); return; }
    const v = laes(tekst, true), f = fejltekst(v);
    if (f && behold) { setTekst(vis(value)); return; }
    if (f) { setFejl(f); send(""); return; }
    setTekst(vis(v)); send(v);
  };
  const vaelg = (v) => { setTekst(vis(v)); setFejl(""); send(v); };
  return { tekst, fejl, skriv, faerdig, vaelg };
}

function Skrivefelt({ s, k, pladsholder, tegn, knap, readOnly, disabled, min: _min, max: _max, step: _step, type: _type, value: _v, onChange: _o, behold: _b, className = "", children, ...p }) { // eslint-disable-line no-unused-vars
  const [aaben, setAaben] = useState(false);
  const input = useRef(null), lukketTid = useRef(0);
  const luk = useCallback(() => { lukketTid.current = Date.now(); setAaben(false); }, []);
  const laast = readOnly || disabled;
  return (
    <span className={`a-vaelger a-vaelger--${k} ${className}`}>
      <input ref={input} {...p} type="text" inputMode="numeric" autoComplete="off" placeholder={pladsholder} maxLength={10} readOnly={readOnly} disabled={disabled} value={s.tekst} aria-invalid={s.fejl || p["aria-invalid"] ? true : undefined}
        onChange={(e) => s.skriv(e.target.value)} onBlur={laast ? undefined : s.faerdig} onKeyDown={(e) => { if (e.key === "Enter") s.faerdig(); if (e.key === "ArrowDown" && !laast) { e.preventDefault(); setAaben(true); } }} />
      {/* Et klik på knappen lukker først fladen. Den skal ikke åbne igen med det samme */}
      {!laast && <button type="button" className="a-vaelger__knap" aria-label={knap} aria-expanded={aaben} onClick={() => { if (Date.now() - lukketTid.current > 250) setAaben(true); }}>{tegn}</button>}
      {aaben && children({ anker: input, luk, valgt: (v) => { s.vaelg(v); setAaben(false); input.current?.focus(); } })}
      {s.fejl && <small className="a-vaelger__fejl" role="alert">{s.fejl}</small>}
    </span>
  );
}

const Kalendertegn = <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M3 4.5h14v12.5H3zM3 8h14M6.5 2.5v4M13.5 2.5v4" /></svg>;
const Urtegn = <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3"><circle cx="10" cy="10" r="7.2" /><path d="M10 5.8V10l2.8 1.8" /></svg>;

export function DatoInput(p) {
  const { min, max } = p;
  const fejltekst = (v) => (!v ? "Skriv datoen som dd.mm.åååå, fx 05.01.2027." : min && v < min ? `Vælg ${visDato(min)} eller senere.` : max && v > max ? `Vælg ${visDato(max)} eller tidligere.` : "");
  const s = useSkrivefelt({ ...p, laes: laesDato, vis: visDato, fejltekst });
  return <Skrivefelt {...p} s={s} k="dato" pladsholder="dd.mm.åååå" tegn={Kalendertegn} knap="Åbn kalender">{({ anker, luk, valgt }) => <Boble anker={anker} onLuk={luk} navn="Kalender" className="a-kal"><Kalender valgt={p.value} min={min} max={max} onVaelg={valgt} /></Boble>}</Skrivefelt>;
}

function Kalender({ valgt, min, max, onVaelg }) {
  const i = idag();
  const inden = (x) => (min && x < min ? min : max && x > max ? max : x);
  const [her, setHer] = useState(() => inden(/^\d{4}-/.test(valgt || "") ? valgt : i));
  const gitter = useRef(null), flyt = useRef(false);
  useEffect(() => { if (flyt.current) { flyt.current = false; gitter.current?.querySelector("[data-start]")?.focus(); } }, [her]);
  const [y, m] = her.split("-").map(Number), foerste = `${her.slice(0, 7)}-01`;
  const start = plus(foerste, -((new Date(foerste).getUTCDay() + 6) % 7));
  const dage = Array.from({ length: 42 }, (_, n) => plus(start, n)).filter((x, n, a) => n < 35 || a[35].slice(0, 7) === her.slice(0, 7));
  const maaned = (n) => { const x = new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7), sidste = new Date(Date.UTC(y, m + n, 0)).getUTCDate(); return inden(`${x}-${to(Math.min(+her.slice(8), sidste))}`); };
  const tast = (e) => {
    const ny = { ArrowLeft: () => plus(her, -1), ArrowRight: () => plus(her, 1), ArrowUp: () => plus(her, -7), ArrowDown: () => plus(her, 7), PageUp: () => maaned(-1), PageDown: () => maaned(1) }[e.key]?.();
    if (ny) { e.preventDefault(); flyt.current = true; setHer(inden(ny)); }
  };
  return (
    <>
      <div className="a-kal__top">
        <button type="button" aria-label="Forrige måned" disabled={!!min && foerste <= min} onClick={() => setHer(maaned(-1))}>‹</button>
        <b aria-live="polite">{MDR[m - 1]} {y}</b>
        <button type="button" aria-label="Næste måned" disabled={!!max && maaned(1).slice(0, 7) === her.slice(0, 7)} onClick={() => setHer(maaned(1))}>›</button>
      </div>
      <div className="a-kal__uge" aria-hidden="true">{[1, 2, 3, 4, 5, 6, 0].map((n) => <span key={n}>{UGEDAGE[n].slice(0, 2)}</span>)}</div>
      <div className="a-kal__dage" ref={gitter} onKeyDown={tast}>{dage.map((x) => (
        <button key={x} type="button" data-start={x === her || undefined} tabIndex={x === her ? 0 : -1} aria-label={fmtDate(x, false, { cap: false })} aria-pressed={x === valgt} aria-current={x === i ? "date" : undefined} disabled={(!!min && x < min) || (!!max && x > max)} className={x.slice(0, 7) === her.slice(0, 7) ? undefined : "er-anden"} onClick={() => onVaelg(x)}>{+x.slice(8)}</button>
      ))}</div>
    </>
  );
}

const KVARTER = Array.from({ length: 57 }, (_, n) => `${to(Math.floor(n / 4) + 7)}:${to((n % 4) * 15)}`); // 07.00 til 21.00
export function TidInput(p) {
  const s = useSkrivefelt({ ...p, laes: laesTid, vis: visTid, fejltekst: (v) => (v ? "" : "Skriv tiden som tt.mm, fx 17.30.") });
  const tider = p.value && !KVARTER.includes(p.value) ? [...KVARTER, p.value].sort() : KVARTER, start = p.value || "10:00";
  const tast = (e) => { const n = { ArrowDown: "nextElementSibling", ArrowUp: "previousElementSibling" }[e.key]; if (n) { e.preventDefault(); document.activeElement?.[n]?.focus(); } };
  return <Skrivefelt {...p} s={s} k="tid" pladsholder="tt.mm" tegn={Urtegn} knap="Vis tider">{({ anker, luk, valgt }) => (
    <Boble anker={anker} onLuk={luk} navn="Vælg tid" className="a-tidsliste"><div onKeyDown={tast}>{tider.map((t) => <button key={t} type="button" data-start={t === start || undefined} aria-pressed={t === p.value} onClick={() => valgt(t)}>{visTid(t)}</button>)}</div></Boble>
  )}</Skrivefelt>;
}
