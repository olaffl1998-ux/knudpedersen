import { useEffect, useState } from "react";
import { Link, createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { lagerUrl } from "@/admin/billeder";
import { hentNed } from "@/admin/csv";
import { KATEGORIER, STATUSSER, SYNLIGHEDER, antal, kr, tid } from "@/admin/navne";
import { kan } from "@/admin/session";
import { Besked, Felt, GemKnap, Ingen, Vindue, data, side, useHandling } from "@/admin/ui";
import { eksporterProdukter, hentProdukter, produktKald } from "@/lib/produkt-fns";
import { thumb } from "@/lib/site";

const tekst = (v, m = 60) => (typeof v === "string" || typeof v === "number" ? String(v).slice(0, m) || undefined : undefined);
const kun = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
export const Route = createFileRoute("/admin/_ind/produkter/")({
  // Forsiden linker hertil med ?mangler=noget
  validateSearch: (s) => kun({ q: tekst(s.q, 100), kategori: tekst(s.kategori), maerke: tekst(s.maerke), status: tekst(s.status), synlighed: tekst(s.synlighed), mangler: tekst(s.mangler), sorter: tekst(s.sorter), side: Number(s.side) > 1 ? Math.floor(Number(s.side)) : undefined }),
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => (kan(context.mig, "produkter") ? data(await hentProdukter({ data: deps })) : null),
  staleTime: 0,
  ...side,
  component: Produkter,
});

function Produkter() {
  const { mig } = Route.useRouteContext();
  const d = Route.useLoaderData();
  const s = Route.useSearch();
  const gaa = useNavigate({ from: "/admin/produkter/" });
  const [valgt, setValgt] = useState(() => new Set());
  const [q, setQ] = useState(s.q || "");
  const [fold, setFold] = useState(false); // filtrene er foldet sammen på mobil
  const ret = (x) => gaa({ search: (f) => kun({ ...f, side: undefined, ...x }), replace: true, resetScroll: false });
  useEffect(() => { if (q === (s.q || "")) return; const t = setTimeout(() => ret({ q: q.trim() || undefined }), 300); return () => clearTimeout(t); }, [q]); // eslint-disable-line react-hooks/exhaustive-deps
  // Valget gælder kun de produkter, listen viser nu
  const filter = JSON.stringify({ ...s, side: undefined, sorter: undefined });
  useEffect(() => setValgt(new Set()), [filter]);
  if (!d) return <Ingen />;
  const maaPris = d.maaPris, sideNr = s.side || 1, sider = Math.ceil(d.antal / 50);
  const vaelg = { status: kan(mig, "produktstatus", "rediger"), synlighed: kan(mig, "produkter", "offentliggoer"), pris: kan(mig, "priser", "rediger") };
  const maaVaelge = vaelg.status || vaelg.synlighed || vaelg.pris;
  const her = d.produkter.map((p) => p.nr), alleHer = her.length > 0 && her.every((n) => valgt.has(n));
  const maerker = [...new Map(d.maerker.filter((m) => !s.kategori || m.kategori === s.kategori).map((m) => [m.slug, m.navn])).entries()].sort((a, b) => a[1].localeCompare(b[1], "da"));
  const filtreret = Object.keys(s).some((k) => !["side", "sorter"].includes(k));
  const brugte = ["kategori", "maerke", "status", "synlighed", "sorter"].filter((k) => s[k]).length + (s.mangler && s.mangler !== "gennemgang" ? 1 : 0);
  const Valg = ({ navn, k, alle = "Alle", children }) => <Felt som="select" label={navn} value={s[k] === "gennemgang" ? "" : s[k] || ""} onChange={(e) => ret({ [k]: e.target.value || undefined, ...(k === "kategori" ? { maerke: undefined } : {}) })}><option value="">{alle}</option>{children}</Felt>;
  return (
    <>
      <div className="a-top"><h1>Produkter</h1>
        <div className="a-knapper">
          {kan(mig, "import_eksport", "opret") && <Link to="/admin/produkter/import" className="a-knap a-knap--let">Importér</Link>}
          {kan(mig, "import_eksport", "eksporter") && <Eksport s={s} antalP={d.antal} />}
          {kan(mig, "produkter", "opret") && <Link to="/admin/produkter/$nr" params={{ nr: "ny" }} className="a-knap">Tilføj produkt</Link>}
        </div>
      </div>
      <form className="a-kort a-soeg" role="search" onSubmit={(e) => { e.preventDefault(); ret({ q: q.trim() || undefined }); }}>
        <Felt label="Søg på mærke, model eller reference" type="search" value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="button" className="a-link a-soeg__fold" aria-expanded={fold} onClick={() => setFold(!fold)}>{fold ? "Skjul filtre" : "Filtre og sortering"}{brugte > 0 && ` (${brugte} valgt)`}</button>
        <div className={`a-soeg__valg${fold ? "" : " er-lukket"}`}>
          {Valg({ navn: "Kategori", k: "kategori", children: KATEGORIER.map(([k, n]) => <option key={k} value={k}>{n}</option>) })}
          {Valg({ navn: "Mærke", k: "maerke", children: maerker.map(([k, n]) => <option key={k} value={k}>{n}</option>) })}
          {Valg({ navn: "Status", k: "status", children: STATUSSER.map((x) => <option key={x}>{x}</option>) })}
          {Valg({ navn: "Synlighed", k: "synlighed", alle: "Ikke arkiverede", children: [...SYNLIGHEDER.map((x) => <option key={x}>{x}</option>), <option key="alle" value="alle">Alle</option>] })}
          {Valg({ navn: "Mangler", k: "mangler", alle: "Vis alle", children: [<option key="b" value="billede">Mangler billede</option>, maaPris && <option key="p" value="pris">Mangler pris</option>, maaPris && <option key="n" value="noget">Mangler billede eller pris</option>, !maaPris && s.mangler === "noget" && <option key="n" value="noget">Mangler billede</option>] })}
          {Valg({ navn: "Sortér efter", k: "sorter", alle: "Nyeste", children: [maaPris && <option key="o" value="pris_op">Pris, lav til høj</option>, maaPris && <option key="n" value="pris_ned">Pris, høj til lav</option>, <option key="m" value="maerke">Mærke</option>, <option key="g" value="gennemgaaet">Sidst gennemgået, ældste først</option>] })}
        </div>
        <div className="a-filtre"><button type="button" aria-pressed={s.mangler === "gennemgang"} onClick={() => ret({ mangler: s.mangler === "gennemgang" ? undefined : "gennemgang" })}>Ikke gennemgået i 90 dage</button></div>
      </form>
      <div className="a-top a-top--lille">
        <p role="status">{filtreret ? `${antal(d.antal, "produkt", "produkter")} af ${d.alle.toLocaleString("da-DK")}` : antal(d.antal, "produkt", "produkter")}. Rolex er ikke med, fordi det indhold er låst.</p>
        {filtreret && <button type="button" className="a-link" onClick={() => { setQ(""); gaa({ search: {}, replace: true }); }}>Nulstil filtre</button>}
      </div>
      {maaVaelge && valgt.size > 0 && <Flere valgt={valgt} d={d} vaelg={vaelg} onAlle={() => setValgt(new Set(d.numre))} onIngen={() => setValgt(new Set())} />}
      {d.produkter.length === 0 ? <p className="a-kort a-tom">{filtreret ? "Ingen produkter passer til søgningen." : "Der er ingen produkter endnu."}</p> : (
        <div className="a-pl" role="table" aria-label="Produkter">
          <div className={`a-pl__hoved${maaVaelge ? "" : " a-pl--uden"}`} role="row">
            {maaVaelge && <span role="columnheader"><input type="checkbox" aria-label="Vælg alle på siden" checked={alleHer} onChange={() => setValgt((v) => { const n = new Set(v); her.forEach((x) => (alleHer ? n.delete(x) : n.add(x))); return n; })} /></span>}
            <span role="columnheader">Billede</span><span role="columnheader">Produkt</span><span role="columnheader">Pris</span><span role="columnheader">Status</span><span role="columnheader">Sidst gennemgået</span>
          </div>
          {d.produkter.map((p) => (
            <div key={p.nr} className={`a-pl__r${maaVaelge ? "" : " a-pl--uden"}${valgt.has(p.nr) ? " er-valgt" : ""}`} role="row">
              {maaVaelge && <span role="cell"><input type="checkbox" aria-label={`Vælg ${p.maerke} ${p.navn} ${p.ref}`} checked={valgt.has(p.nr)} onChange={() => setValgt((v) => { const n = new Set(v); if (!n.delete(p.nr)) n.add(p.nr); return n; })} /></span>}
              <span role="cell" className="a-pl__foto">{p.billede ? <img src={thumb(lagerUrl(p.billede, d.lager))} alt="" loading="lazy" width="64" height="64" /> : <em>Intet billede</em>}</span>
              <span role="cell" className="a-pl__navn"><Link to="/admin/produkter/$nr" params={{ nr: String(p.nr) }}><small>{p.maerke}</small><b>{p.navn}</b></Link><small>{p.ref || "Uden reference"}</small></span>
              <span role="cell" className="a-pl__pris">{maaPris ? kr(p.pris) : <span className="a-graa">Skjult for din rolle</span>}</span>
              <span role="cell" className="a-pl__status"><span>{p.status}</span>{p.synlighed !== "Offentliggjort" && <em className="a-maerkat">{p.synlighed}</em>}</span>
              <span role="cell" className="a-pl__gen"><small>{p.gennemgaaet ? <>{tid(p.gennemgaaet)}{p.af && <><br />{p.af}</>}</> : "Aldrig"}</small></span>
            </div>
          ))}
        </div>
      )}
      {sider > 1 && (
        <nav className="a-sider" aria-label="Sider">
          <Link to="/admin/produkter" search={(f) => kun({ ...f, side: sideNr > 2 ? sideNr - 1 : undefined })} disabled={sideNr <= 1} className="a-knap a-knap--let">Forrige</Link>
          <span>Side {sideNr} af {sider}</span>
          <Link to="/admin/produkter" search={(f) => ({ ...f, side: sideNr + 1 })} disabled={sideNr >= sider} className="a-knap a-knap--let">Næste</Link>
        </nav>
      )}
    </>
  );
}

function Eksport({ s, antalP }) {
  const h = useHandling();
  const { side: _side, ...filtre } = s; // eslint-disable-line no-unused-vars
  return <span className="a-gem"><GemKnap type="button" className="a-knap a-knap--let" venter={h.venter} disabled={h.venter || !antalP} tekst="Laver filen …" onClick={() => h.koer(() => eksporterProdukter({ data: filtre }), { efter: (r) => hentNed(`produkter-${new Date().toISOString().slice(0, 10)}.csv`, r.csv) })}>Eksportér listen</GemKnap>{h.status && <Besked status={h.status} />}</span>;
}

/** Handlinger på de valgte produkter. Alle ændringer skal bekræftes, og priser vises før og efter */
function Flere({ valgt, d, vaelg, onAlle, onIngen }) {
  const router = useRouter();
  const [v, setV] = useState(null); // { fn, tekst, vaerdi }
  const [priser, setPriser] = useState(false);
  const h = useHandling();
  const n = valgt.size, numre = [...valgt];
  const faerdig = (t) => { setV(null); setPriser(false); onIngen(); router.invalidate(); h.setStatus({ ok: t }); };
  return (
    <section className="a-flere" aria-label="Valgte produkter">
      <b role="status">{antal(n, "produkt", "produkter")} valgt</b>
      {n < d.antal && <button type="button" className="a-link" onClick={onAlle}>Vælg alle {d.antal.toLocaleString("da-DK")} i listen</button>}
      <button type="button" className="a-link" onClick={onIngen}>Fravælg</button>
      <span className="a-knapper">
        {vaelg.status && <select aria-label="Skift status på de valgte" value="" onChange={(e) => setV({ h: "status", vaerdi: e.target.value, tekst: `Skift status til "${e.target.value}" på ${antal(n, "produkt", "produkter")}?` })}><option value="" disabled>Skift status …</option>{STATUSSER.map((x) => <option key={x}>{x}</option>)}</select>}
        {vaelg.synlighed && <select aria-label="Skift synlighed på de valgte" value="" onChange={(e) => setV({ h: "synlighed", vaerdi: e.target.value, tekst: { Offentliggjort: `Offentliggør ${antal(n, "produkt", "produkter")}? De bliver synlige på hjemmesiden med det samme.`, Kladde: `Skjul ${antal(n, "produkt", "produkter")}? De bliver til kladder og forsvinder fra hjemmesiden.`, Arkiveret: `Arkivér ${antal(n, "produkt", "produkter")}? De forsvinder fra hjemmesiden, men kan altid gendannes.` }[e.target.value] })}><option value="" disabled>Skift synlighed …</option><option value="Offentliggjort">Offentliggør</option><option value="Kladde">Skjul (kladde)</option><option value="Arkiveret">Arkivér</option></select>}
        {vaelg.status && <button type="button" className="a-knap a-knap--let" onClick={() => setV({ h: "gennemgaaet", tekst: `Markér ${antal(n, "produkt", "produkter")} som gennemgået i dag med dit navn?` })}>Markér som gennemgået</button>}
        {vaelg.pris && <button type="button" className="a-knap a-knap--let" onClick={() => setPriser(true)}>Ret priser</button>}
      </span>
      {v && (
        <Vindue titel="Er du sikker?" onLuk={() => !h.venter && setV(null)}>
          <p>{v.tekst}</p><Besked status={h.status} />
          <div className="a-knapper"><GemKnap type="button" venter={h.venter} onClick={() => h.koer(() => produktKald({ data: { fn: "adm_produkter_flere", args: { p_numre: numre, p_handling: v.h, p_vaerdi: v.vaerdi ?? null } } }), { efter: () => faerdig("Produkterne er opdateret") })}>Ja, gør det</GemKnap><button type="button" className="a-knap a-knap--let" disabled={h.venter} onClick={() => setV(null)}>Fortryd</button></div>
        </Vindue>
      )}
      {priser && <Priser numre={numre} onLuk={() => setPriser(false)} onFaerdig={() => faerdig("Priserne er opdateret")} />}
    </section>
  );
}

const rund = (n, til) => Math.max(1, til ? Math.round(n / til) * til || til : Math.round(n));
function Priser({ numre, onLuk, onFaerdig }) {
  const [liste, setListe] = useState(null);
  const [art, setArt] = useState("procent");
  const [tal, setTal] = useState("");
  const [til, setTil] = useState(100);
  const [vis, setVis] = useState(false);
  const h = useHandling();
  const g = useHandling();
  useEffect(() => { h.koer(() => produktKald({ data: { fn: "adm_produkt_priser", args: { p_numre: numre } } }), { efter: (r) => setListe(r.data) }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const x = /^-?\d{1,9}([.,]\d{1,2})?$/.test(tal.trim()) ? Number(tal.trim().replace(",", ".")) : null;
  const gyldig = x !== null && (art === "fast" ? x >= 1 && Number.isInteger(x) : x !== 0 && (art !== "procent" || (x > -100 && x <= 500)));
  const ny = (p) => (art === "fast" ? x : p === null ? null : rund(art === "procent" ? p * (1 + x / 100) : p + x, til));
  const linjer = gyldig && liste ? liste.map((p) => ({ ...p, ny: ny(p.pris) })) : [];
  const aendres = linjer.filter((p) => p.ny !== null && p.ny !== p.pris), uden = art === "fast" ? 0 : linjer.filter((p) => p.pris === null).length;
  return (
    <Vindue titel="Ret priser" onLuk={() => !g.venter && onLuk()}>
      <form onSubmit={(e) => { e.preventDefault(); if (!vis) { setVis(true); return; } g.koer(() => produktKald({ data: { fn: "adm_priser_flere", args: { p_linjer: aendres.map((p) => ({ nr: p.nr, foer: p.pris, efter: p.ny })) } } }), { efter: onFaerdig }); }}>
        <Besked status={h.status} />
        <div className="a-to">
          <Felt som="select" label="Sådan ændres prisen" value={art} onChange={(e) => { setArt(e.target.value); setVis(false); }}><option value="procent">Læg til eller træk fra i procent</option><option value="beloeb">Læg til eller træk fra i kroner</option><option value="fast">Samme pris på alle</option></Felt>
          <Felt label={art === "procent" ? "Procent, fx 5 eller -10" : art === "fast" ? "Pris i kroner" : "Kroner, fx 500 eller -500"} inputMode={art === "fast" ? "numeric" : "text"} required value={tal} onChange={(e) => { setTal(e.target.value); setVis(false); }} fejl={tal.trim() && !gyldig ? "Skriv et gyldigt tal" : undefined} />
          {art !== "fast" && <Felt som="select" label="Afrunding" value={til} onChange={(e) => { setTil(Number(e.target.value)); setVis(false); }}><option value={100}>Til nærmeste 100 kr.</option><option value={10}>Til nærmeste 10 kr.</option><option value={0}>Til hele kroner</option></Felt>}
        </div>
        {vis && (
          <>
            <p><b>{antal(aendres.length, "pris ændres", "priser ændres")}.</b>{uden > 0 && ` ${antal(uden, "produkt", "produkter")} uden pris springes over.`} Kontrollér listen, før du gemmer.</p>
            <div className="a-tabel a-tabel--hoej"><table className="a-foerefter"><thead><tr><th>Produkt</th><th>Før</th><th>Efter</th></tr></thead><tbody>{aendres.map((p) => <tr key={p.nr}><th scope="row">{p.navn}<small>{p.ref}</small></th><td>{kr(p.pris)}</td><td><b>{kr(p.ny)}</b></td></tr>)}</tbody></table></div>
          </>
        )}
        <Besked status={g.status} />
        <div className="a-knapper">
          {vis ? <GemKnap venter={g.venter} disabled={g.venter || !aendres.length}>Gem {antal(aendres.length, "ny pris", "nye priser")}</GemKnap> : <button type="submit" className="a-knap" disabled={!gyldig || !liste}>Vis før og efter</button>}
          <button type="button" className="a-knap a-knap--let" disabled={g.venter} onClick={onLuk}>Fortryd</button>
        </div>
        <div className="a-filtre"><button type="button" aria-pressed={s.mangler === "gennemgang"} onClick={() => ret({ mangler: s.mangler === "gennemgang" ? undefined : "gennemgang" })}>Ikke gennemgået i 90 dage</button></div>
      </form>
    </Vindue>
  );
}
