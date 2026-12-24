import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { kraevLogin } from "@/admin/session";
import { saetKatalog } from "@/data/katalog";
import { hentIndhold } from "@/lib/server-fns";
import { vaelgEn } from "@/lib/useEn";

/** Forhåndsvisning af et produkt, indhold eller åbningstider inde i admin. Viser det, der står i formularen, uden at gemme noget */
export const Route = createFileRoute("/admin_/vis")({
  validateSearch: (s) => (s.en ? { en: 1 } : {}),
  beforeLoad: kraevLogin,
  head: () => ({ meta: [{ title: "Forhåndsvisning | Knud Pedersen" }, { name: "robots", content: "noindex, nofollow" }] }),
  headers: () => ({ "Cache-Control": "no-store, private", "X-Robots-Tag": "noindex, nofollow", "X-Frame-Options": "SAMEORIGIN", "Content-Security-Policy": "frame-ancestors 'self'", "Referrer-Policy": "no-referrer" }),
  component: Vis,
});

function Vis() {
  const en = !!Route.useSearch().en;
  const [Side, setSide] = useState(null);
  useEffect(() => {
    let aktiv = true;
    (async () => {
      let d = null;
      try { d = JSON.parse(sessionStorage.getItem("kp-vis")); } catch { /* ingen data */ }
      if (d?.tider || d?.type || d?.hoejtid) {
        vaelgEn(en);
        const [{ default: VisIndhold }, nu] = await Promise.all([import("@/admin/VisIndhold"), hentIndhold().catch(() => null)]);
        if (aktiv) setSide(() => () => <VisIndhold d={d} nu={nu} en={en} />);
        return;
      }
      if (!d?.raekke) { setSide(() => () => <p className="container" style={{ padding: 40 }}>Åbn forhåndsvisningen fra admin.</p>); return; }
      const [w, j, p] = await Promise.all([import("@/components/views/WatchView"), import("@/components/views/JewelleryView"), import("@/components/views/PensView")]);
      const r = { ...d.raekke };
      // Varen vises, som om den var offentliggjort. Den gemte udgave skjules, så den ikke står der to gange
      const gammel = r.noegle;
      r.slug = `${r.slug}-vis`;
      r.noegle = "vis";
      vaelgEn(en);
      saetKatalog({ v: `vis-${Date.now()}`, b: d.lager || "", r: {}, n: [r], s: gammel ? [gammel] : [], f: null });
      if (!aktiv) return;
      setSide(() => () => (r.kategori === "ur" ? <w.default slug={`${r.maerke}-${r.slug}`} en={en} /> : r.kategori === "smykke" ? <j.PieceView brand={r.maerke} piece={r.slug} en={en} /> : <p.PenView slug={r.slug} en={en} />));
    })();
    return () => { aktiv = false; };
  }, [en]);
  // Links og knapper fører ikke væk fra forhåndsvisningen
  return <div onSubmitCapture={(e) => { e.preventDefault(); e.stopPropagation(); }} onClickCapture={(e) => { if (e.target.closest("a")) { e.preventDefault(); e.stopPropagation(); } }}><style>{".cookie{display:none!important}"}</style>{Side && <Side />}</div>;
}
