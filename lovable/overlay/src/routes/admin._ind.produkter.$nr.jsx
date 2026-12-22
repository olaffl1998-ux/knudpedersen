import { useEffect, useRef, useState } from "react";
import { Link, createFileRoute, useBlocker, useNavigate, useRouter } from "@tanstack/react-router";
import Billeder from "@/admin/Billeder";
import { FELTNAVNE, KATEGORIER, STATUSSER, TYPER, antal, feltvaerdi, tid } from "@/admin/navne";
import { kan } from "@/admin/session";
import { Besked, Felt, GemKnap, Ingen, Vindue, data, side, useHandling } from "@/admin/ui";
import { hentProdukt, hentProdukter, produktKald } from "@/lib/produkt-fns";

export const Route = createFileRoute("/admin/_ind/produkter/$nr")({
  validateSearch: (s) => (s.ny ? { ny: 1 } : {}),
  loader: async ({ context, params }) => {
    const nr = Number(params.nr);
    if (params.nr === "ny") return kan(context.mig, "produkter", "opret") ? { ...data(await hentProdukter({ data: { side: 1 } })), produkt: null, produkter: null, numre: null } : null;
    if (!kan(context.mig, "produkter") || !Number.isInteger(nr) || nr < 1) return null;
    return data(await hentProdukt({ data: { nr } })) ?? { findesIkke: true };
  },
  staleTime: 0,
  ...side,
  component: function Side() {
    const d = Route.useLoaderData();
    const { nr } = Route.useParams();
    if (!d) return <Ingen />;
    if (d.findesIkke) return <div className="a-kort a-tom"><h1>Produktet findes ikke</h1><p>Det er måske slettet.</p><Link to="/admin/produkter" className="a-knap a-knap--let">Til produkter</Link></div>;
    return <Produkt key={nr} d={d} />;
  },
});

const FELTER = ["kategori", "maerke", "navn", "navn_en", "ref", "pris", "stoerrelse", "materiale", "urvaerk", "vandtaethed", "leveres_paa", "kollektion", "skive", "type", "tekst_da", "tekst_en", "billeder", "status"];
const NY = { kategori: "ur", maerke: "", status: "Spørg butikken", billeder: [] };
const tilForm = (p) => Object.fromEntries(FELTER.map((k) => [k, k === "billeder" ? p[k] ?? [] : p[k] === null || p[k] === undefined ? "" : String(p[k])]));
const ens = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const prisTal = (t) => { const x = t.replace(/\s|kr\.?/gi, "").replace(/,00$/, ""); return /^\d+$/.test(x) || /^\d{1,3}(\.\d{3})+$/.test(x) ? Number(x.replace(/\./g, "")) : null; };

function Produkt({ d }) {
  const { mig } = Route.useRouteContext();
  const { ny: netopOprettet } = Route.useSearch();
  const router = useRouter();
  const gaa = useNavigate();
  const p = d.produkt, nyt = !p;
  const [start, setStart] = useState(() => tilForm(p ?? NY));
  const [f, setF] = useState(start);
  const [version, setVersion] = useState(p?.version ?? null);
  const [sender, setSender] = useState(false);
  const [dublet, setDublet] = useState([]);
  const [vis, setVis] = useState(false);
  const [bekraeft, setBekraeft] = useState(null);
  const gem = useHandling(), h = useHandling();
  const forlader = useRef(false);
  const rettet = FELTER.filter((k) => !ens(f[k], start[k]));
  const ugemt = rettet.length > 0 || sender;
  const synlighed = p?.synlighed ?? "Kladde", fast = !!p?.foerst_offentliggjort;
  const maa = {
    felt: nyt ? kan(mig, "produkter", "opret") : kan(mig, "produkter", "rediger"), pris: kan(mig, "priser", "rediger"), status: kan(mig, "produktstatus", "rediger"), tekst: kan(mig, "produkttekster", "rediger"),
    billeder: kan(mig, "billeder", "rediger") && kan(mig, "billeder", "opret"), offentliggoer: kan(mig, "produkter", "offentliggoer"), opret: kan(mig, "produkter", "opret"), fokus: kan(mig, "i_fokus", "rediger") && kan(mig, "i_fokus", "offentliggoer"),
  };
  const maaNoget = maa.felt || maa.pris || maa.status || maa.tekst || maa.billeder;
  const saet = (k, v) => { setF((x) => ({ ...x, [k]: v })); if (gem.status?.ok) gem.setStatus(null); };

  // Hentes nye oplysninger (efter gem), følger formularen med, hvis der ikke er rettet imens
  useEffect(() => { if (!p || p.version === version) return; const n = tilForm(p); if (!ugemt) setF(n); setStart(n); setVersion(p.version); }, [p]); // eslint-disable-line react-hooks/exhaustive-deps
  const spaerre = useBlocker({ shouldBlockFn: () => ugemt && !forlader.current, enableBeforeUnload: () => ugemt && !forlader.current, withResolver: true });

  // Findes referencen allerede?
  useEffect(() => {
    const ref = f.ref.trim();
    if (!ref || (!nyt && ref === start.ref && dublet.length === 0 && !rettet.includes("ref"))) { setDublet([]); return; }
    let aktiv = true;
    const t = setTimeout(() => produktKald({ data: { fn: "adm_produkt_dublet", args: { p_ref: ref, p_nr: p?.nr ?? null } } }).then((r) => aktiv && setDublet(r.ok ? r.data : [])).catch(() => null), 400);
    return () => { aktiv = false; clearTimeout(t); };
  }, [f.ref]); // eslint-disable-line react-hooks/exhaustive-deps

  const maerker = d.maerker.filter((m) => m.kategori === f.kategori);
  const prisFejl = f.pris.trim() && !prisTal(f.pris) ? "Skriv et helt tal, fx 24500. Lad feltet være tomt for \"Pris på forespørgsel\"" : undefined;
  function aendringer() {
    const x = {};
    for (const k of nyt ? FELTER.filter((y) => f[y] !== "" && !(y === "billeder" && !f.billeder.length)) : rettet) x[k] = k === "pris" ? (f.pris.trim() ? prisTal(f.pris) : null) : k === "billeder" ? f.billeder : f[k].trim() || null;
    return x;
  }
  /** Gemmer. synlig: skift synlighed i samme omgang */
  const gemNu = (synlig, ok) => {
    if (prisFejl) { gem.setStatus({ fejl: "Prisen kan ikke læses. Ret den, og prøv igen." }); return; }
    const x = { ...aendringer(), ...(synlig ? { synlighed: synlig } : {}) };
    return gem.koer(() => produktKald({ data: { fn: "adm_produkt_gem", args: { p_nr: p?.nr ?? null, p_data: x, p_version: version } } }), {
      ok, efter: async (r) => {
        setStart(f); setVersion(r.data.version); setBekraeft(null);
        if (nyt) { forlader.current = true; await gaa({ to: "/admin/produkter/$nr", params: { nr: String(r.data.nr) }, search: { ny: 1 }, replace: true }); } else await router.invalidate();
      },
    });
  };
  const handling = (fn, args, ok, efter) => h.koer(() => produktKald({ data: { fn, args } }), { ok, efter: efter ?? (() => router.invalidate()) });
  const link = p && synlighed === "Offentliggjort" ? { ur: `/ur/${p.maerke}-${p.slug}`, smykke: `/smykker/${p.maerke}/${p.slug}` }[p.kategori] ?? `/maerker/montblanc/penne-og-tilbehoer/${p.slug}` : null;
  const visRaekke = () => {
    const raekke = { ...(p ?? {}), noegle: p?.noegle, slug: p?.slug ?? "ny", kategori: f.kategori, maerke: f.maerke, ...Object.fromEntries(FELTER.map((k) => [k, k === "pris" ? prisTal(f.pris) : k === "billeder" ? f.billeder : f[k] || null])), ref: f.ref, navn: f.navn || "Uden navn" };
    delete raekke.gennemgaaet_af; delete raekke.gennemgaaet;
    sessionStorage.setItem("kp-vis", JSON.stringify({ raekke, lager: d.lager }));
    setVis(true);
  };
  const T = (k, x = {}) => <Felt label={FELTNAVNE[k]} value={f[k]} readOnly={!maa.felt} onChange={(e) => saet(k, e.target.value)} {...x} />;
  const ur = f.kategori === "ur", smykke = f.kategori === "smykke";
  const manglerEn = f.tekst_da.trim() && !f.tekst_en.trim();

  return (
    <>
      <p><Link to="/admin/produkter" className="a-link">Til produkter</Link></p>
      <div className="a-top">
        <div><h1 className="a-produkt__h">{nyt ? "Tilføj produkt" : `${d.maerkenavn} ${p.navn}`}</h1>
          {!nyt && <p className="a-produkt__meta"><span className={`a-status a-status--${synlighed === "Offentliggjort" ? "ok" : "x"}`}>{synlighed}</span>{d.iFokus && <em className="a-maerkat">I fokus på forsiden</em>}{link && <a href={link} target="_blank" rel="noreferrer">Se på hjemmesiden<span className="sr-only"> (åbner i en ny fane)</span></a>}</p>}
        </div>
      </div>
      {!maaNoget && <p className="a-besked">Din rolle kan se produkter, men ikke rette dem.</p>}
      {netopOprettet && !gem.status && synlighed === "Kladde" && <p className="a-besked a-besked--ok" role="status">Produktet er gemt som kladde. Det vises først på hjemmesiden, når du offentliggør det.</p>}

      <form id="produkt" onSubmit={(e) => { e.preventDefault(); gemNu(null, "Produktet er gemt"); }}>
        <fieldset className="a-kort" disabled={gem.venter}><legend>Grundoplysninger</legend>
          <div className="a-to">
            <Felt som="select" label="Kategori" required value={f.kategori} disabled={!maa.felt || fast} hjaelp={fast && maa.felt ? "Kan ikke ændres, når produktet har været offentliggjort, for så skifter adressen." : undefined} onChange={(e) => { saet("kategori", e.target.value); saet("maerke", ""); }}>{KATEGORIER.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</Felt>
            <Felt som="select" label="Mærke" required value={f.maerke} disabled={!maa.felt || fast} onChange={(e) => saet("maerke", e.target.value)}><option value="" disabled>Vælg mærke</option>{maerker.map((m) => <option key={m.slug} value={m.slug}>{m.navn}</option>)}</Felt>
            {T("navn", { required: true, maxLength: 200 })}
            {T("ref", { maxLength: 80 })}
            {!ur && T("navn_en", { maxLength: 200, hjaelp: "Vises på de engelske sider. Er feltet tomt, oversættes de almindelige ord selv." })}
            {smykke && <Felt som="select" label="Type" value={f.type || "Andet"} disabled={!maa.felt} onChange={(e) => saet("type", e.target.value)}>{TYPER.map((x) => <option key={x}>{x}</option>)}</Felt>}
          </div>
          {dublet.length > 0 && <div className="a-besked a-besked--afvig" role="status"><b>Referencen findes allerede</b> på {dublet.map((x, i) => <span key={x.nr}>{i > 0 && ", "}<a href={`/admin/produkter/${x.nr}`} target="_blank" rel="noreferrer">{x.navn}</a>{x.synlighed !== "Offentliggjort" && ` (${x.synlighed.toLowerCase()})`}</span>)}. Du kan godt gemme alligevel.</div>}
        </fieldset>

        <fieldset className="a-kort" disabled={gem.venter}><legend>Pris og status</legend>
          <div className="a-to">
            {kan(mig, "priser") && <Felt label="Vejledende pris i kroner" inputMode="numeric" value={f.pris} readOnly={!maa.pris} fejl={prisFejl} hjaelp={f.pris.trim() ? undefined : "Tomt felt vises som \"Pris på forespørgsel\"."} onChange={(e) => saet("pris", e.target.value)} />}
            <Felt som="select" label="Status" value={f.status} disabled={!maa.status} onChange={(e) => saet("status", e.target.value)}>{STATUSSER.map((x) => <option key={x}>{x}</option>)}</Felt>
          </div>
        </fieldset>

        <fieldset className="a-kort" disabled={gem.venter}><legend>Specifikationer</legend>
          <div className="a-to">
            {!smykke && T("stoerrelse", { maxLength: 60, placeholder: ur ? "41 mm" : undefined })}
            {T("materiale", { maxLength: 120, placeholder: ur ? "Stål" : undefined })}
            {ur && <>{T("urvaerk", { maxLength: 160, placeholder: "Automatik" })}{T("vandtaethed", { maxLength: 60, placeholder: "200 m" })}
              <Felt som="select" label="Leveres på" value={f.leveres_paa} disabled={!maa.felt} onChange={(e) => saet("leveres_paa", e.target.value)}><option value="">Ikke angivet</option><option>Rem</option><option>Lænke</option></Felt>
              {T("kollektion", { maxLength: 120 })}{T("skive", { maxLength: 120, placeholder: "Sort" })}</>}
          </div>
        </fieldset>

        <fieldset className="a-kort" disabled={gem.venter}><legend>Beskrivelse</legend>
          <Felt som="textarea" rows={5} label="Dansk" maxLength={4000} value={f.tekst_da} readOnly={!maa.tekst} hjaelp={ur && !f.tekst_da.trim() ? "Er feltet tomt, bruges den korte beskrivelse, som siden selv laver ud fra specifikationerne." : undefined} onChange={(e) => saet("tekst_da", e.target.value)} />
          <Felt som="textarea" rows={5} label="Engelsk" maxLength={4000} value={f.tekst_en} readOnly={!maa.tekst} onChange={(e) => saet("tekst_en", e.target.value)} />
          {maa.tekst && manglerEn && <p className="a-besked a-besked--afvig">Den engelske tekst mangler. Den danske vises aldrig på de engelske sider.</p>}
        </fieldset>

        <fieldset className="a-kort" disabled={gem.venter}><legend>Billeder</legend>
          <Billeder liste={f.billeder} lager={d.lager} maa={maa.billeder} onSender={setSender} onRet={(l) => saet("billeder", l)} />
        </fieldset>
      </form>

      <div className="a-gemlinje">
        <Besked status={gem.status} />
        <div className="a-knapper">
          {maaNoget && <GemKnap form="produkt" venter={gem.venter} disabled={gem.venter || sender || (!nyt && !rettet.length)}>{nyt ? "Gem som kladde" : "Gem"}</GemKnap>}
          <button type="button" className="a-knap a-knap--let" disabled={!f.maerke} onClick={visRaekke}>Forhåndsvis</button>
          {!nyt && maa.offentliggoer && synlighed !== "Offentliggjort" && <button type="button" className="a-knap a-knap--let" disabled={gem.venter || sender} onClick={() => setBekraeft("Offentliggjort")}>{synlighed === "Arkiveret" ? "Gendan og offentliggør" : "Offentliggør"}</button>}
          {!gem.venter && ugemt && <span className="a-graa" role="status">{sender ? "Billeder sendes" : "Ikke gemt endnu"}</span>}
        </div>
        {!nyt && rettet.length > 0 && synlighed === "Offentliggjort" && <small>Når du gemmer, ændres hjemmesiden med det samme.</small>}
      </div>

      {!nyt && (
        <section className="a-kort" aria-labelledby="flere"><h2 id="flere">Flere handlinger</h2>
          <p>{p.gennemgaaet ? `Sidst gennemgået ${tid(p.gennemgaaet)}${p.gennemgaaet_af ? ` af ${p.gennemgaaet_af}` : ""}.` : "Produktet er aldrig markeret som gennemgået."}</p>
          <div className="a-knapper">
            {maa.status && <button type="button" className="a-knap a-knap--let" disabled={h.venter} onClick={() => handling("adm_produkter_flere", { p_numre: [p.nr], p_handling: "gennemgaaet" }, "Produktet er markeret som gennemgået")}>Markér som gennemgået</button>}
            {maa.fokus && !d.iFokus && <button type="button" className="a-knap a-knap--let" disabled={h.venter} onClick={() => handling("adm_fokus", { p_nr: p.nr }, "Produktet er nu i fokus på forsiden")}>Vælg til "I fokus"</button>}
            {maa.opret && <button type="button" className="a-knap a-knap--let" disabled={h.venter} onClick={() => handling("adm_produkt_kopier", { p_nr: p.nr }, undefined, (r) => gaa({ to: "/admin/produkter/$nr", params: { nr: String(r.data) }, search: { ny: 1 } }))}>Kopiér</button>}
            {maa.offentliggoer && synlighed === "Offentliggjort" && <button type="button" className="a-knap a-knap--let" onClick={() => setBekraeft("Kladde")}>Skjul</button>}
            {maa.offentliggoer && synlighed === "Arkiveret" && <button type="button" className="a-knap a-knap--let" onClick={() => setBekraeft("Kladde")}>Gendan som kladde</button>}
            {maa.offentliggoer && synlighed !== "Arkiveret" && <button type="button" className="a-knap a-knap--let" onClick={() => setBekraeft("Arkiveret")}>Arkivér</button>}
            {mig.fuld && synlighed === "Arkiveret" && <button type="button" className="a-knap a-knap--let a-knap--roed" onClick={() => setBekraeft("slet")}>Slet permanent</button>}
          </div>
          <Besked status={h.status} />
        </section>
      )}
      {d.historik && <Historik liste={d.historik} />}

      {bekraeft && bekraeft !== "slet" && (
        <Vindue titel={{ Offentliggjort: "Offentliggør produktet?", Kladde: synlighed === "Arkiveret" ? "Gendan som kladde?" : "Skjul produktet?", Arkiveret: "Arkivér produktet?" }[bekraeft]} onLuk={() => !gem.venter && setBekraeft(null)}>
          <p>{{ Offentliggjort: "Produktet bliver synligt på hjemmesiden med det samme. Se gerne forhåndsvisningen først.", Kladde: "Produktet bliver en kladde og kan ikke ses på hjemmesiden.", Arkiveret: "Produktet forsvinder fra hjemmesiden og fra listen. Du kan altid gendanne det." }[bekraeft]}{rettet.length > 0 && " Dine rettelser gemmes samtidig."}</p>
          <Besked status={gem.status} />
          <div className="a-knapper"><GemKnap type="button" venter={gem.venter} onClick={() => gemNu(bekraeft, { Offentliggjort: "Produktet er offentliggjort", Kladde: "Produktet er nu en kladde", Arkiveret: "Produktet er arkiveret" }[bekraeft])}>Ja, gør det</GemKnap>
            {bekraeft === "Offentliggjort" && <button type="button" className="a-knap a-knap--let" onClick={() => { setBekraeft(null); visRaekke(); }}>Forhåndsvis først</button>}
            <button type="button" className="a-knap a-knap--let" disabled={gem.venter} onClick={() => setBekraeft(null)}>Fortryd</button></div>
        </Vindue>
      )}
      {bekraeft === "slet" && (
        <Vindue titel="Slet permanent?" onLuk={() => !h.venter && setBekraeft(null)}>
          <p><b>{d.maerkenavn} {p.navn} {p.ref}</b> slettes og kan ikke gendannes. Historikken bliver stående.</p><Besked status={h.status} />
          <div className="a-knapper"><GemKnap type="button" className="a-knap a-knap--fare" venter={h.venter} tekst="Sletter …" onClick={() => handling("adm_produkt_slet", { p_nr: p.nr }, undefined, () => { forlader.current = true; return gaa({ to: "/admin/produkter" }); })}>Slet permanent</GemKnap><button type="button" className="a-knap a-knap--let" disabled={h.venter} onClick={() => setBekraeft(null)}>Fortryd</button></div>
        </Vindue>
      )}
      {vis && <Forhaandsvisning onLuk={() => setVis(false)} titel={f.navn} />}
      {spaerre.status === "blocked" && (
        <Vindue titel="Du har ikke gemt" onLuk={spaerre.reset}>
          <p>{sender ? "Der sendes stadig billeder." : `${antal(rettet.length, "felt er", "felter er")} rettet, men ikke gemt.`} Hvis du forlader siden, går det tabt.</p>
          <div className="a-knapper"><button type="button" className="a-knap" autoFocus onClick={spaerre.reset}>Bliv på siden</button><button type="button" className="a-knap a-knap--let" onClick={spaerre.proceed}>Forlad uden at gemme</button></div>
        </Vindue>
      )}
    </>
  );
}

/** Viser siden, som den bliver, også med rettelser der ikke er gemt */
function Forhaandsvisning({ onLuk, titel }) {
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

const HANDLING = { rettet: "Rettet", oprettet: "Oprettet", offentliggjort: "Offentliggjort", arkiveret: "Arkiveret", gendannet: "Gendannet", skjult: "Skjult", "gennemgået": "Markeret som gennemgået" };
function Historik({ liste }) {
  const [alle, setAlle] = useState(false);
  return (
    <section className="a-kort" aria-labelledby="hist"><h2 id="hist">Historik</h2>
      {liste.length === 0 ? <p>Der er ikke ændret noget, siden produktet blev flyttet til databasen.</p> : (
        <ol className="a-historik">{liste.slice(0, alle ? 100 : 8).map((x) => (
          <li key={x.id}><p><b>{HANDLING[x.handling] ?? x.handling[0].toUpperCase() + x.handling.slice(1)}</b> <span className="a-graa">{tid(x.tid)}{x.bruger ? ` af ${x.bruger}` : ""}</span></p>
            {x.handling !== "gennemgået" && x.efter && <ul>{Object.keys(x.efter).filter((k) => FELTNAVNE[k]).map((k) => <li key={k}>{FELTNAVNE[k]}: <s>{kort(feltvaerdi(k, x.foer?.[k]))}</s> <span aria-hidden="true">→</span><span className="sr-only"> ændret til </span> {k === "billeder" && x.foer?.billeder?.length === x.efter.billeder?.length ? "rækkefølge eller beskrivelse ændret" : kort(feltvaerdi(k, x.efter[k]))}</li>)}</ul>}
          </li>
        ))}</ol>
      )}
      {!alle && liste.length > 8 && <button type="button" className="a-link" onClick={() => setAlle(true)}>Vis alle {liste.length}</button>}
    </section>
  );
}
const kort = (t) => (t.length > 160 ? `${t.slice(0, 160)} …` : t);
