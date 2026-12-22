import { useCallback, useEffect, useRef, useState } from "react";
import { Link, createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import LogoLoader from "@/components/LogoLoader";
import { MailAdvarsel } from "@/admin/Booking";
import { HenvendelseVindue, STATUS, TYPER, farve } from "@/admin/Henvendelse";
import { hentNed } from "@/admin/csv";
import { antal, idag, tid } from "@/admin/navne";
import { kan, opdaterMig } from "@/admin/session";
import { Besked, Felt, GemKnap, Ingen, data, side, useHandling } from "@/admin/ui";
import { eksporter } from "@/lib/admin-fns";
import { hentHenvendelser } from "@/lib/booking-fns";

const kun = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
const tekst = (v) => (typeof v === "string" ? v.slice(0, 60) || undefined : undefined);
const DATO = /^\d{4}-\d{2}-\d{2}$/;
export const Route = createFileRoute("/admin/_ind/henvendelser")({
  // Kun filtre står i adressen. Søgeord og kundeoplysninger gør aldrig
  validateSearch: (s) => kun({ status: ["gamle", "Spam", ...STATUS].includes(s.status) ? s.status : undefined, type: TYPER.includes(s.type) ? s.type : undefined, ansvarlig: tekst(s.ansvarlig), fra: DATO.test(s.fra || "") ? s.fra : undefined, til: DATO.test(s.til || "") ? s.til : undefined, side: Number(s.side) > 1 ? Math.floor(Number(s.side)) : undefined, id: tekst(s.id) }),
  ...side,
  component: function Side() { const { mig } = Route.useRouteContext(); return mig.maaSeHenvendelser ? <Liste mig={mig} /> : <Ingen />; },
});

function Liste({ mig }) {
  const s = Route.useSearch();
  const gaa = useNavigate({ from: "/admin/henvendelser" }), router = useRouter();
  const [q, setQ] = useState("");
  const [soeg, setSoeg] = useState("");
  const [o, setO] = useState({ d: null, fejl: "", henter: true });
  const nr = useRef(0);
  const eks = useHandling();
  const ret = useCallback((x) => gaa({ search: (f) => kun({ ...f, side: undefined, ...x }), replace: true, resetScroll: false }), [gaa]);
  useEffect(() => { const t = setTimeout(() => setSoeg(q.trim()), 300); return () => clearTimeout(t); }, [q]);
  const { id, ...filtre } = s, valg = JSON.stringify(kun({ ...filtre, q: soeg || undefined }));
  const hent = useCallback(async () => {
    const n = ++nr.current;
    setO((x) => ({ ...x, fejl: "", henter: true }));
    try { const d = data(await hentHenvendelser({ data: JSON.parse(valg) })); if (n === nr.current && d) setO({ d, fejl: "", henter: false }); }
    catch (e) { if (n === nr.current) setO((x) => ({ ...x, fejl: /Noget gik|adgang/.test(e?.message || "") ? e.message : "Henvendelserne kunne ikke hentes.", henter: false })); }
  }, [valg]);
  useEffect(() => { hent(); }, [hent]);
  useEffect(() => { const f = () => { if (document.visibilityState === "visible") hent(); }; document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, [hent]);
  const d = o.d, t = d?.tal, side_ = s.side || 1, sider = d ? Math.ceil(d.antal / 50) : 1;
  const maaEks = kan(mig, "henvendelser_salg", "eksporter") || kan(mig, "henvendelser_service", "eksporter");
  // Genvejene øverst er de samme filtre som nedenfor, med antal på
  const genveje = t ? [["Alle", t.alle, {}], ["Nye", t.nye, { status: "Ny" }], ["Mine henvendelser", t.mine, { ansvarlig: "mig" }], ["Over 24 timer uden svar", t.gamle, { status: "gamle" }], ["Spam", t.spam, { status: "Spam" }]] : [];
  const brugte = ["type", "fra", "til"].filter((k) => s[k]).length + (s.ansvarlig && s.ansvarlig !== "mig" ? 1 : 0) + (s.status && !["Ny", "gamle", "Spam"].includes(s.status) ? 1 : 0);
  return (
    <>
      <div className="a-top"><h1>Henvendelser</h1><div className="a-knapper">
        {d?.brugte && <Link to="/admin/brugte-ure" className="a-knap a-knap--let">Ønsker om brugte ure</Link>}
        {maaEks && <GemKnap type="button" className="a-knap a-knap--let" venter={eks.venter} tekst="Henter …" onClick={() => eks.koer(() => eksporter({ data: { type: "Besked" } }), { ok: "Filen er hentet. Slet den igen, når du ikke skal bruge den.", efter: (r) => hentNed(`henvendelser-${idag()}.csv`, r.csv) })}>Eksportér til Excel</GemKnap>}
      </div></div>
      <Besked status={eks.status} />
      {d && <MailAdvarsel d={d} maaRette={d.maaIndstille} hvad="henvendelser" />}
      {t && <div className="a-filtre" role="group" aria-label="Genveje">{genveje.map(([n, x, f]) => { const paa = !soeg && s.status === f.status && s.ansvarlig === f.ansvarlig; return <button key={n} type="button" aria-pressed={paa} onClick={() => { setQ(""); setSoeg(""); ret({ status: undefined, ansvarlig: undefined, ...f }); }}>{n} <span>{x}</span></button>; })}</div>}
      <form className="a-kort a-soeg" role="search" onSubmit={(e) => { e.preventDefault(); setSoeg(q.trim()); }}>
        <Felt label="Søg på navn, e-mail, telefon eller produkt" type="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
        <details><summary>Filtre{brugte > 0 && ` (${brugte} valgt)`}</summary>
          <div className="a-soeg__valg">
            <Felt som="select" label="Type" value={s.type || ""} onChange={(e) => ret({ type: e.target.value || undefined })}><option value="">Alle</option>{TYPER.map((x) => <option key={x}>{x}</option>)}</Felt>
            <Felt som="select" label="Status" value={s.status || ""} onChange={(e) => ret({ status: e.target.value || undefined })}><option value="">Alle undtagen spam</option>{STATUS.map((x) => <option key={x}>{x}</option>)}<option value="gamle">Over 24 timer uden svar</option><option>Spam</option></Felt>
            <Felt som="select" label="Ansvarlig" value={s.ansvarlig || ""} onChange={(e) => ret({ ansvarlig: e.target.value || undefined })}><option value="">Alle</option><option value="mig">Mig</option><option value="ingen">Ingen valgt</option>{(d?.medarbejdere ?? []).map((m) => <option key={m.id} value={m.id}>{m.navn}</option>)}</Felt>
            <Felt label="Modtaget fra" type="date" value={s.fra || ""} max={idag()} onChange={(e) => ret({ fra: e.target.value || undefined })} />
            <Felt label="Modtaget til" type="date" value={s.til || ""} max={idag()} onChange={(e) => ret({ til: e.target.value || undefined })} />
          </div>
          {brugte > 0 && <button type="button" className="a-link" onClick={() => ret({ type: undefined, status: undefined, ansvarlig: undefined, fra: undefined, til: undefined })}>Nulstil filtre</button>}
        </details>
      </form>
      {o.fejl && <div className="a-kort a-overblik__fejl" role="alert"><p>{o.fejl} Prøv igen om et øjeblik.</p><button type="button" className="a-knap" onClick={hent}>Prøv igen</button></div>}
      {!d && !o.fejl && <div className="a-venter a-venter--lav"><LogoLoader size="m" text="Henter henvendelser …" /></div>}
      {d && !o.fejl && (
        <div aria-busy={o.henter || undefined}>
          <p role="status" className="a-graa">{antal(d.antal, "henvendelse", "henvendelser")}.</p>
          {d.raekker.length === 0 ? <p className="a-kort a-tom">{["Ny", "gamle"].includes(s.status) ? "Du er helt ajour." : "Der er ingen henvendelser at vise."}</p> : (
            <ul className="a-raekker">{d.raekker.map((x) => (
              <li key={x.id} className={x.ny ? "er-ulaest" : undefined}><button type="button" onClick={() => ret({ id: x.id, side: s.side })}>
                <span><b>{x.navn}</b>{x.ny && <span className="sr-only"> (ny eller ulæst)</span>}<small>{[...new Set([x.type, x.emne, x.produkt, x.maerke].filter(Boolean))].join(" · ")}</small>{x.ansvarlig && <small>Ansvarlig: {x.ansvarlig}</small>}</span>
                <span>{tid(x.modtaget)}{x.gammel && <em className="a-afvig">Over 24 timer uden svar</em>}</span>
                <span className={`a-status a-status--${farve(x.status)}`}>{x.status}</span>
              </button></li>
            ))}</ul>
          )}
          {sider > 1 && <nav className="a-sider" aria-label="Sider"><button type="button" className="a-knap a-knap--let" disabled={side_ <= 1} onClick={() => ret({ side: side_ - 1 > 1 ? side_ - 1 : undefined })}>Forrige</button><span>Side {side_} af {sider}</span><button type="button" className="a-knap a-knap--let" disabled={side_ >= sider} onClick={() => ret({ side: side_ + 1 })}>Næste</button></nav>}
        </div>
      )}
      {id && <HenvendelseVindue key={id} id={id} mig={mig} medarbejdere={d?.medarbejdere ?? []} bookere={d?.bookere ?? []} mailOpsat={d?.mailOpsat} onLuk={() => ret({ id: undefined, side: s.side })} onAendret={() => { hent(); opdaterMig().then((ok) => ok && router.invalidate()); }} />}
    </>
  );
}
