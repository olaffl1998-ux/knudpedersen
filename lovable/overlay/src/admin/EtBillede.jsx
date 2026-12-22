import { useRef, useState } from "react";
import LogoLoader from "@/components/LogoLoader";
import { announce } from "@/lib/announce";
import { thumb } from "@/lib/site";
import { MAKS_MB, TILLAD, lagerUrl, sendBillede, tjekFil } from "./billeder";

/** Ét billede til indhold: vælg, skift eller fjern. Det gemmes først på indholdet, når der trykkes Gem */
export default function EtBillede({ label, hjaelp, vaerdi, onRet, lager, maa, onSender }) {
  const [del, setDel] = useState(null);
  const [fejl, setFejl] = useState(null); // { tekst, fil }
  const input = useRef(null);
  async function upload(fil) {
    const x = tjekFil(fil);
    if (x) { setFejl({ tekst: x }); return; }
    setFejl(null); setDel(0); onSender?.(true);
    try { onRet(await sendBillede(fil, setDel)); announce("Billedet er tilføjet. Husk at gemme."); } catch (e) { setFejl({ tekst: e.message, fil }); }
    setDel(null); onSender?.(false);
  }
  return (
    <div className="a-felt a-etbillede" role="group" aria-label={label}>
      <span className="a-etbillede__navn">{label}</span>
      {vaerdi ? <img src={thumb(lagerUrl(vaerdi, lager))} alt={`${label}, som det er valgt nu`} /> : <p className="a-graa">Intet billede</p>}
      {del !== null && <div className="a-slip__sender"><LogoLoader size="s" text={`Sender billedet … ${Math.round(del * 100)} %`} delay={0} /><progress max={1} value={del} aria-label="Sender billedet" /></div>}
      {maa && del === null && <div className="a-knapper"><button type="button" className="a-knap a-knap--let" onClick={() => input.current?.click()}>{vaerdi ? "Skift billede" : "Vælg billede"}<span className="sr-only">: {label}</span></button>{vaerdi && <button type="button" className="a-link a-link--fare" onClick={() => onRet("")}>Fjern<span className="sr-only"> {label}</span></button>}</div>}
      <input ref={input} type="file" accept={TILLAD} hidden aria-label={label} onChange={(e) => { const f = e.target.files[0]; e.target.value = ""; if (f) upload(f); }} />
      {fejl && <p className="a-besked a-besked--fejl" role="alert">{fejl.tekst} {fejl.fil && <button type="button" className="a-link" onClick={() => upload(fejl.fil)}>Prøv igen</button>}</p>}
      {maa && <small>{hjaelp} JPG, PNG eller WebP, højst {MAKS_MB} MB.</small>}
    </div>
  );
}
