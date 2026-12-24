"use client";

import { useEffect, useState } from "react";
import { hoejtid } from "@/data/indhold";
import { effekt, effekter, nytaarOm } from "@/lib/hoejtid";
import { LOGO } from "@/lib/site";

const to = (n: number) => String(n).padStart(2, "0");
const ur = (ms: number, en: boolean) => {
  const s = Math.floor(ms / 1000), d = Math.floor(s / 86400);
  return `${d ? `${d} ${en ? (d > 1 ? "days" : "day") : d > 1 ? "dage" : "dag"} ` : ""}${to(Math.floor(s / 3600) % 24)}:${to(Math.floor(s / 60) % 60)}:${to(s % 60)}`;
};

/** Nytårshilsen på forsiden med nedtælling. Vises kun, når nytårstemaet er tændt (se /admin/hoejtid). Fyrværkeriet kommer fra hoejtid/motor.js */
export default function Nytaar({ en = false }: { en?: boolean }) {
  const h = hoejtid(), vis = effekt(h.valg) === "nytaar", taeller = effekter(h.e).nedtaelling;
  // Serveren skriver ikke tallene, for de er forkerte et sekund senere. Pladsen er sat af, så intet hopper
  const [om, setOm] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    if (!vis) return;
    let foer: number | null = null, proeve = false;
    const slaa = () => { if (proeve) return; const n = nytaarOm(); if (foer !== null && n === null) window.dispatchEvent(new Event("kp-midnat")); foer = n; setOm(n); };
    // Forhåndsvisningen i admin kan afspille midnat
    const afspil = () => { proeve = true; setOm(null); window.dispatchEvent(new Event("kp-midnat")); setTimeout(() => { proeve = false; foer = null; slaa(); }, 6000); };
    slaa(); const t = setInterval(slaa, 1000); window.addEventListener("kp-afspil-midnat", afspil);
    return () => { clearInterval(t); window.removeEventListener("kp-afspil-midnat", afspil); };
  }, [vis]);
  if (!vis) return null;
  const nedad = taeller && om !== null, godt = en ? "Happy New Year" : "Godt nytår";
  return (
    <section className="nytaar" aria-label={en ? "New Year greeting" : "Nytårshilsen"}>
      <div className="nytaar__tryk">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="nytaar__skjold" src={LOGO.dark} alt="" width={LOGO.width} height={LOGO.height} decoding="async" />
        {nedad ? <p className="nytaar__stor" aria-hidden="true"><small>{en ? "New Year in" : "Nytår om"}</small><span>{om ? ur(om, en) : "\u00a0"}</span></p> : <p className="nytaar__stor er-nytaar"><span>{godt}</span></p>}
        <p className="nytaar__lille">{nedad ? `${godt} ${en ? "from" : "fra"} Knud Pedersen` : en ? "from Knud Pedersen" : "fra Knud Pedersen"}</p>
      </div>
    </section>
  );
}
