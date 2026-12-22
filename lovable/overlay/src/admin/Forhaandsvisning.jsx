import { useEffect, useRef, useState } from "react";

/** Viser siden, som den bliver, også med rettelser der ikke er gemt. Det, der skal vises, lægges i sessionStorage under kp-vis (se admin_.vis.jsx) */
export const visUgemt = (d) => sessionStorage.setItem("kp-vis", JSON.stringify(d));
export default function Forhaandsvisning({ onLuk, titel }) {
  const [en, setEn] = useState(false);
  const [mobil, setMobil] = useState(false);
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} className="a-vis" aria-label={`Forhåndsvisning af ${titel}`} onCancel={(e) => { e.preventDefault(); onLuk(); }}>
      <div className="a-vis__top"><b>Forhåndsvisning</b>
        <span className="a-filtre"><button type="button" aria-pressed={!en} onClick={() => setEn(false)}>Dansk</button><button type="button" aria-pressed={en} onClick={() => setEn(true)}>Engelsk</button><button type="button" aria-pressed={!mobil} onClick={() => setMobil(false)}>Computer</button><button type="button" aria-pressed={mobil} onClick={() => setMobil(true)}>Mobil</button></span>
        <button type="button" className="a-knap a-knap--let" onClick={onLuk}>Luk</button>
      </div>
      <div className="a-vis__flade"><iframe key={String(en)} title={`Sådan ser ${titel} ud på hjemmesiden`} src={`/admin/vis${en ? "?en=1" : ""}`} className={mobil ? "er-mobil" : ""} /></div>
    </dialog>
  );
}
