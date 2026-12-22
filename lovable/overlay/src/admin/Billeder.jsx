import { useEffect, useRef, useState } from "react";
import LogoLoader from "@/components/LogoLoader";
import { announce } from "@/lib/announce";
import { thumb } from "@/lib/site";
import { MAKS_MB, TILLAD, lagerUrl, sendBillede, tjekFil } from "./billeder";
import { Felt } from "./ui";

const flyt = (l, fra, til) => { const n = [...l]; n.splice(til, 0, n.splice(fra, 1)[0]); return n; };

/** Produktets billeder: upload flere ad gangen, træk dem i rækkefølge, og skriv en beskrivelse. Det første er hovedbilledet */
export default function Billeder({ liste, onRet, lager, maa, onSender }) {
  const [koe, setKoe] = useState(null); // { nr, antal, del }
  const [fejl, setFejl] = useState([]); // [{ fil, tekst, igen }]
  const [over, setOver] = useState(false);
  const [traek, setTraek] = useState(null);
  const input = useRef(null);
  const nu = useRef(liste);
  useEffect(() => { nu.current = liste; }, [liste]);
  const saet = (l) => { nu.current = l; onRet(l); };

  async function upload(filer) {
    if (!filer.length || koe) return;
    const plads = 20 - nu.current.length;
    const nye = filer.slice(0, plads).map((fil) => ({ fil, tekst: tjekFil(fil) }));
    const f = [...nye.filter((x) => x.tekst), ...filer.slice(plads).map((fil) => ({ fil, tekst: "Der kan højst være 20 billeder på et produkt." }))], klar = nye.filter((x) => !x.tekst).map((x) => x.fil);
    setFejl(f);
    onSender?.(true);
    let ok = 0;
    for (const [i, fil] of klar.entries()) {
      setKoe({ nr: i, antal: klar.length, del: 0 });
      try {
        const src = await sendBillede(fil, (del) => setKoe({ nr: i, antal: klar.length, del }));
        saet([...nu.current, { src }]); ok++;
      } catch (e) {
        f.push({ fil, tekst: e.message, igen: true }); setFejl([...f]);
        // Uden forbindelse stoppes der, så resten ikke fejler én for én
        if (/Forbindelsen|logget ud/.test(e.message)) { klar.slice(i + 1).forEach((r) => f.push({ fil: r, tekst: "Er ikke sendt endnu.", igen: true })); setFejl([...f]); break; }
      }
    }
    setKoe(null); onSender?.(false);
    if (ok) announce(`${ok} af ${filer.length} billeder er tilføjet. Husk at gemme produktet.`);
  }
  const vaelg = (e) => { const f = [...e.target.files]; e.target.value = ""; upload(f); };
  const flytTil = (fra, til) => { if (til < 0 || til >= liste.length) return; saet(flyt(liste, fra, til)); announce(`Billedet er flyttet til plads ${til + 1} af ${liste.length}`); };
  // Træk med mus eller finger. Billedet bytter plads med det, der er under fingeren
  const start = (e, i) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* fingeren er løftet */ } setTraek(i); };
  const bevaeg = (e) => {
    if (traek === null) return;
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-billede]");
    const til = el ? Number(el.dataset.billede) : -1;
    if (til >= 0 && til !== traek) { saet(flyt(nu.current, traek, til)); setTraek(til); }
  };
  const igen = fejl.filter((x) => x.igen).map((x) => x.fil);
  return (
    <div>
      {liste.length === 0 && <p className="a-graa">Produktet har ingen billeder.</p>}
      <ul className="a-billeder">{liste.map((b, i) => (
        <li key={b.src} data-billede={i} className={traek === i ? "er-traek" : undefined}>
          <div className="a-billeder__foto"
            {...(maa ? { onPointerDown: (e) => e.pointerType === "mouse" && start(e, i), onPointerMove: bevaeg, onPointerUp: () => setTraek(null), onPointerCancel: () => setTraek(null) } : {})}>
            <img src={thumb(lagerUrl(b.src, lager))} alt={b.da || `Billede ${i + 1}`} draggable={false} />
            {i === 0 && <span className="a-billeder__hoved">Hovedbillede</span>}
            {maa && liste.length > 1 && <button type="button" className="a-billeder__greb" aria-label={`Træk billede ${i + 1}, eller brug piletasterne`}
              onPointerDown={(e) => { e.stopPropagation(); start(e, i); }}
              onKeyDown={(e) => { const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (d) { e.preventDefault(); flytTil(i, i + d); } }}><span aria-hidden="true">⠿</span></button>}
          </div>
          {maa ? (
            <>
              <div className="a-billeder__valg">
                <button type="button" className="a-link" disabled={i === 0} onClick={() => flytTil(i, i - 1)} aria-label={`Flyt billede ${i + 1} frem`}>←</button>
                <button type="button" className="a-link" disabled={i === liste.length - 1} onClick={() => flytTil(i, i + 1)} aria-label={`Flyt billede ${i + 1} tilbage`}>→</button>
                {i > 0 && <button type="button" className="a-link" onClick={() => flytTil(i, 0)}>Gør til hovedbillede</button>}
                <button type="button" className="a-link a-link--fare" onClick={() => saet(liste.filter((_, j) => j !== i))} aria-label={`Fjern billede ${i + 1}`}>Fjern</button>
              </div>
              <Felt label="Beskrivelse (dansk)" maxLength={300} value={b.da || ""} onChange={(e) => saet(liste.map((x, j) => (j === i ? { ...x, da: e.target.value } : x)))} />
              <Felt label="Beskrivelse (engelsk)" maxLength={300} value={b.en || ""} onChange={(e) => saet(liste.map((x, j) => (j === i ? { ...x, en: e.target.value } : x)))} />
            </>
          ) : b.da && <p>{b.da}</p>}
        </li>
      ))}</ul>
      {maa && (
        <div className={`a-slip${over ? " er-over" : ""}`} onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setOver(true); } }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); upload([...e.dataTransfer.files]); }}>
          {koe ? (
            <div className="a-slip__sender"><LogoLoader size="m" text="Sender billeder …" delay={0} progress={{ done: koe.nr + (koe.del >= 1 ? 1 : 0), total: koe.antal, unit: "billeder" }} />
              <progress max={koe.antal} value={koe.nr + koe.del} aria-label="Sender billeder" /></div>
          ) : (
            <>
              <button type="button" className="a-knap a-knap--let" onClick={() => input.current?.click()}>Tilføj billeder</button>
              <p className="a-graa">Vælg flere på én gang, eller træk dem hertil. JPG, PNG eller WebP, højst {MAKS_MB} MB pr. billede. Over 1.600 px i bredden giver forstørrelsesglas på siden.</p>
            </>
          )}
          <input ref={input} type="file" accept={TILLAD} multiple hidden onChange={vaelg} />
        </div>
      )}
      {fejl.length > 0 && (
        <div className="a-besked a-besked--fejl" role="alert">
          <ul className="a-punkter">{fejl.map((x, i) => <li key={i}><b>{x.fil.name}</b>: {x.tekst}</li>)}</ul>
          {igen.length > 0 && !koe && <button type="button" className="a-knap a-knap--let" onClick={() => upload(igen)}>Prøv igen</button>}
        </div>
      )}
    </div>
  );
}
