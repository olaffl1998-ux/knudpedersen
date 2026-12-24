import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouterState } from "@tanstack/react-router";
import { effekt, effekter } from "@/lib/hoejtid";
import css from "@/styles/hoejtid.css?url";

/** Ingen effekter på Rolex-siderne og på booking. På de andre sider ligger Rolex-felterne over lærredet (styles/hoejtid.css) */
const UDEN = /^\/(rolex|rolex-certified-pre-owned|book-tid|en\/book)(\/|$)/;
const SIDE = { "/": "forside", "/en": "forside", "/om-os": "om-os", "/en/about": "om-os", "/ure": "ure", "/en/watches": "ure" };
const HUSK = "kp-effekt-stop", AEG = "kp-guldaeg";
const laes = (n) => { try { return localStorage.getItem(n); } catch { return null; } };
const gem = (n, v) => { try { if (v) localStorage.setItem(n, v); else localStorage.removeItem(n); } catch { /* privat vindue */ } };

/** Højtidseffekterne på hjemmesiden. Vælges af Digital Arkitekt i /admin/hoejtid. vis = forhåndsvisning i admin: { sti, rolig } */
export default function Hoejtid({ valg, til, vis: proeve }) {
  const rigtig = useRouterState({ select: (s) => s.location.pathname }), sti = (proeve?.sti ?? rigtig).replace(/(.)\/$/, "$1");
  const [type, setType] = useState(null), [rolig, setRolig] = useState(null), [stop, setStop] = useState(false), [rude, setRude] = useState(null), [hilsen, setHilsen] = useState(null);
  const laerred = useRef(null), motor = useRef(null);
  // Datoen og den besøgendes valg kendes først i browseren
  useEffect(() => {
    const t = effekt(valg), m = window.matchMedia("(prefers-reduced-motion: reduce)"), f = () => setRolig(m.matches);
    setType(t); setStop(!proeve && laes(HUSK) === t); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f);
  }, [valg, !proeve]);
  const vis = type && !UDEN.test(sti) ? type : null, til1 = vis && !stop && rolig !== null, side = SIDE[sti] ?? null, en = /^\/en(\/|$)/.test(sti), e = effekter(til), noegle = JSON.stringify(e);
  useEffect(() => { const h = document.documentElement; if (vis && !stop) h.dataset.hoejtid = vis; return () => { delete h.dataset.hoejtid; }; }, [vis, stop]);
  const paaAeg = (hvor) => {
    const l = new Set((laes(AEG) || "").split(",").filter(Boolean)); l.add(hvor); gem(AEG, [...l].join()); const n = l.size;
    setHilsen({ nr: Date.now(), tekst: n >= 3 ? (en ? "Happy Easter from Knud Pedersen" : "Glædelig påske fra Knud Pedersen") : en ? `You found a golden egg. ${n} of 3` : `Du fandt et guldæg. ${n} af 3` });
  };
  const siden = useRef(side); siden.current = side;
  // Tegneprogrammet hentes først, når der er en effekt at vise
  useEffect(() => {
    if (!til1) return; let vaek = false, m = null;
    import("./motor").then(({ start }) => { if (!vaek && laerred.current) m = motor.current = start(laerred.current, { type: vis, e, en, rolig, side: siden.current, paaAeg }); }).catch(() => null);
    const midnat = () => m?.midnat(); window.addEventListener("kp-midnat", midnat);
    return () => { vaek = true; m?.slut(); motor.current = null; window.removeEventListener("kp-midnat", midnat); };
  }, [til1, vis, noegle, rolig, en]);
  useEffect(() => { motor.current?.side(side); }, [side, sti]);
  // Mindre bevægelse: frosten står stille på ruden og fjernes med en knap
  useEffect(() => { setRude(til1 && rolig && vis === "jul" && e.frost && side === "forside" ? document.querySelector("main .fx__media") : null); }, [til1, rolig, vis, noegle, side]);
  useEffect(() => { if (!hilsen) return; const u = setTimeout(() => setHilsen(null), 5000); return () => clearTimeout(u); }, [hilsen]);
  if (!vis) return null;
  const tekst = stop ? (en ? "Turn effects on" : "Slå effekter til") : en ? "Turn effects off" : "Slå effekter fra";
  return (
    <>
      <link rel="stylesheet" href={css} precedence="default" />
      {til1 && <canvas ref={laerred} key={`${vis}${rolig}`} className="ht-laerred" aria-hidden="true" />}
      {hilsen && <p key={hilsen.nr} className="ht-hilsen" aria-hidden="true">{hilsen.tekst}</p>}
      {rude && createPortal(<button type="button" className="ht-frost" onClick={() => { motor.current?.fjernFrost(); setRude(null); }}>{en ? "Remove the frost" : "Fjern frosten"}</button>, rude)}
      <button type="button" className="ht-knap" onClick={() => { gem(HUSK, stop ? null : vis); setStop(!stop); }} aria-label={tekst} title={tekst}><Ikon type={vis} stop={stop} /></button>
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
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">{IKON[type]}{stop && <path d="M4 20 20 4" strokeWidth="2" />}</svg>
);
