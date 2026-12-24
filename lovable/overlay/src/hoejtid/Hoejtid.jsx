import { useEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { effekt } from "./kalender";
import css from "@/styles/hoejtid.css?url";

/** Rolex-siderne har aldrig effekter. På de andre sider ligger Rolex-felterne over effekten (styles/hoejtid.css) */
const UDEN = /^\/(rolex|rolex-certified-pre-owned)(\/|$)/;
const HUSK = "kp-effekt-stop";
const laes = () => { try { return localStorage.getItem(HUSK); } catch { return null; } };
const gem = (v) => { try { if (v) localStorage.setItem(HUSK, v); else localStorage.removeItem(HUSK); } catch { /* privat vindue */ } };
const NAVN = { jul: ["sneen", "the snow"], nytaar: ["fyrværkeriet", "the fireworks"], valentin: ["hjerterne", "the hearts"], paaske: ["påskeeffekten", "the Easter effect"] };

/** Højtidseffekten på hjemmesiden. Vælges af Digital Arkitekt i /admin/hoejtid */
export default function Hoejtid({ valg }) {
  const sti = useRouterState({ select: (s) => s.location.pathname });
  const [type, setType] = useState(null), [rolig, setRolig] = useState(true), [stop, setStop] = useState(false);
  // Datoen og den besøgendes valg kendes først i browseren
  useEffect(() => {
    const t = effekt(valg), m = window.matchMedia("(prefers-reduced-motion: reduce)"), f = () => setRolig(m.matches);
    setType(t); setStop(laes() === t); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f);
  }, [valg]);
  const vis = type && !UDEN.test(sti) ? type : null;
  useEffect(() => { const h = document.documentElement; if (vis) h.dataset.hoejtid = vis; return () => { delete h.dataset.hoejtid; }; }, [vis]);
  if (!vis) return null;
  const en = /^\/en(\/|$)/.test(sti), navn = NAVN[vis][en ? 1 : 0];
  const tekst = `${stop ? (en ? "Show" : "Vis") : "Stop"} ${navn}`;
  const skift = () => { gem(stop ? null : vis); setStop(!stop); };
  return (
    <>
      <link rel="stylesheet" href={css} precedence="default" />
      {!rolig && !stop && <Laerred type={vis} className="ht-laerred" />}
      {!rolig && <button type="button" className="ht-knap" onClick={skift} aria-label={tekst} title={tekst}><Ikon type={vis} stop={stop} /></button>}
    </>
  );
}
const IKON = {
  jul: [0, 60, 120].map((g) => <path key={g} transform={`rotate(${g} 12 12)`} d="M12 3v18M9.8 5.2 12 7.4l2.2-2.2M9.8 18.8 12 16.6l2.2 2.2" />),
  nytaar: [0, 45, 90, 135, 180, 225, 270, 315].map((g) => <path key={g} transform={`rotate(${g} 12 12)`} d={g % 90 ? "M12 8.5V5.5" : "M12 8.5V3"} />),
  valentin: <path d="M12 20C5 15 3.5 11.5 4 8.5 4.7 5 9.5 4 12 8c2.5-4 7.300-3 8 .5.5 3-1 6.500-8 11.500Z" />,
  paaske: <path d="M12 3.500c3.500 0 6.500 6 6.500 10a6.500 6.500 0 0 1-13 0c0-4 3-10 6.500-10ZM6 11.500l2-1.500 2 1.500 2-1.500 2 1.500 2-1.500 2 1.500" />,
};
const Ikon = ({ type, stop }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    {IKON[type]}
    {stop && <path d="M4 20 20 4" strokeWidth="2" />}
  </svg>
);
/** Tegneprogrammet hentes først, når der er en effekt at vise */
export function Laerred({ type, className }) {
  const r = useRef(null);
  useEffect(() => {
    let slut = null, vaek = false;
    import("./motor").then((m) => { if (!vaek && r.current) slut = m.start(r.current, type); }).catch(() => null);
    return () => { vaek = true; slut?.(); };
  }, [type]);
  return <canvas ref={r} className={className} aria-hidden="true" />;
}
