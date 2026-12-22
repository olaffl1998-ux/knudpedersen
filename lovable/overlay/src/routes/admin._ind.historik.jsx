import { useEffect, useState } from "react";
import { Link, createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { forskelle, handling, logDetaljer } from "@/admin/aendring";
import { antal, fmtDate, idag, omraadenavn, tid, visDato } from "@/admin/navne";
import { Besked, Felt, GemKnap, Ingen, Vindue, data, side, useHandling } from "@/admin/ui";
import { fmtTime } from "@/data/hours";
import { gendan, hentHistorik, visGendan } from "@/lib/afslutning-fns";

export const maaHistorik = (m) => m.fuld || m.rolle === "butikschef";
const tekst = (v, r = /./) => (typeof v === "string" && r.test(v) ? v.slice(0, 200) : undefined);
const DATO = /^\d{4}-\d{2}-\d{2}$/;
const kun = (x) => Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined && v !== ""));
export const Route = createFileRoute("/admin/_ind/historik")({
  validateSearch: (s) => kun({ omraade: tekst(s.omraade, /^[a-z_]+$/), bruger: tekst(s.bruger), fra: tekst(s.fra, DATO), til: tekst(s.til, DATO), side: Number(s.side) > 1 ? Math.floor(Number(s.side)) : undefined }),
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => (maaHistorik(context.mig) ? data(await hentHistorik({ data: deps })) : null),
  staleTime: 0,
  ...side,
  component: Historik,
});
const klip = (t) => (String(t).length > 200 ? `${String(t).slice(0, 200)} …` : t);

/** Dage og spærringer har datoen som navn */
const navnet = (x) => (/^\d{4}-\d{2}-\d{2}$/.test(x.navn || "") ? visDato(x.navn) : x.navn);
function Historik() {
  const { mig } = Route.useRouteContext();
  const d = Route.useLoaderData();
  const s = Route.useSearch();
  const gaa = useNavigate({ from: "/admin/historik" });
  const [valgt, setValgt] = useState(null);
  const [ok, setOk] = useState("");
  if (!d) return <Ingen />;
  const ret = (x) => { setOk(""); gaa({ search: (f) => kun({ ...f, side: undefined, ...x }), replace: true, resetScroll: false }); };
  const sider = Math.max(1, Math.ceil(d.antal / 50));
  return (
    <>
      <h1>Historik</h1>
      <p>{mig.fuld ? "Alle ændringer i admin: hvem, hvad og hvornår." : "Ændringer i produkter, bookinger og åbningstider: hvem, hvad og hvornår."} Ingen kan rette eller slette i historikken. {mig.fuld ? "Produkter, indhold og åbningstider" : "Produkter og åbningstider"} kan føres tilbage til en tidligere udgave.</p>
      <form className="a-kort a-soeg" onSubmit={(e) => e.preventDefault()}><div className="a-soeg__valg">
        <Felt som="select" label="Område" value={s.omraade || ""} onChange={(e) => ret({ omraade: e.target.value })}><option value="">Alle</option>{d.omraader.map((o) => <option key={o} value={o}>{omraadenavn(o)}</option>)}</Felt>
        <Felt som="select" label="Bruger" value={s.bruger || ""} onChange={(e) => ret({ bruger: e.target.value })}><option value="">Alle</option>{[...new Set([...d.brugere, ...(s.bruger ? [s.bruger] : [])])].map((b) => <option key={b}>{b}</option>)}</Felt>
        <Felt label="Fra dato" type="date" value={s.fra || ""} max={idag()} onChange={(e) => ret({ fra: e.target.value })} />
        <Felt label="Til dato" type="date" value={s.til || ""} max={idag()} onChange={(e) => ret({ til: e.target.value })} />
      </div>{Object.keys(s).some((k) => k !== "side") && <button type="button" className="a-link" onClick={() => ret({ omraade: undefined, bruger: undefined, fra: undefined, til: undefined })}>Nulstil filtre</button>}</form>
      <Besked status={ok ? { ok } : null} />
      <p role="status" className="a-graa">{antal(d.antal, "ændring", "ændringer")}.</p>
      {d.raekker.length === 0 ? <p className="a-kort a-tom">Der er ingen ændringer at vise.</p> : (
        <section className="a-kort" aria-label="Ændringer"><ol className="a-historik a-historik--alt">{d.raekker.map((x) => <Linje key={x.k} x={x} onGendan={() => { setOk(""); setValgt(x); }} />)}</ol></section>
      )}
      {sider > 1 && <nav className="a-sider" aria-label="Sider"><button type="button" className="a-knap a-knap--let" disabled={d.side <= 1} onClick={() => ret({ side: d.side > 2 ? d.side - 1 : undefined })}>Forrige</button><span>Side {d.side} af {sider}</span><button type="button" className="a-knap a-knap--let" disabled={d.side >= sider} onClick={() => ret({ side: d.side + 1 })}>Næste</button></nav>}
      {valgt && <Gendan x={valgt} onLuk={(t) => { setValgt(null); if (t) setOk(t); }} />}
    </>
  );
}

function Linje({ x, onGendan }) {
  const f = x.detaljer || x.handling === "gennemgået" ? [] : forskelle(x.omraade, x.emne, x.foer, x.efter);
  const d = x.detaljer ? logDetaljer(x.detaljer) : "";
  return (
    <li>
      <div className="a-historik__top"><p><b>{handling(x.handling)}</b>{x.navn && <> · {navnet(x)}</>}</p><small className="a-graa">{omraadenavn(x.omraade)} · {x.bruger} · {tid(x.tid)}</small></div>
      {d && <p className="a-graa">{d}</p>}
      {f.length > 0 && <Forskelle liste={f} ny={!x.foer} vaek={!x.efter} />}
      {x.kan && <button type="button" className="a-link" aria-label={`Gendan udgaven fra før ændringen af ${navnet(x) || omraadenavn(x.omraade)} ${tid(x.tid)}`} onClick={onGendan}>{x.handling.includes("slettet") ? "Hent tilbage" : "Gendan udgaven fra før"}</button>}
    </li>
  );
}
/** Før og efter. Er der mange felter, vises de første, og resten foldes ud */
function Forskelle({ liste, ny, vaek }) {
  const [alle, setAlle] = useState(false);
  return (<>
    <ul>{liste.slice(0, alle ? 99 : 6).map(([k, navn, a, b]) => <li key={k}>{navn}: {ny ? klip(b) : vaek ? <s>{klip(a)}</s> : <><s>{klip(a)}</s> <span aria-hidden="true">→</span><span className="sr-only"> ændret til </span> {klip(b)}</>}</li>)}</ul>
    {!alle && liste.length > 6 && <button type="button" className="a-link" onClick={() => setAlle(true)}>Vis alle {liste.length} felter</button>}
  </>);
}

/** Viser, hvad der bliver ændret, før noget gemmes. På produkter vælger man selv felterne */
function Gendan({ x, onLuk }) {
  const router = useRouter();
  const h = useHandling();
  const [d, setD] = useState(null);
  const [fra, setFra] = useState([]); // felter, der er valgt fra
  const [ramt, setRamt] = useState(null);
  const hent = () => h.koer(() => visGendan({ data: { id: x.id } }), { efter: (r) => setD(r.data) });
  useEffect(() => { hent(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const f = d ? forskelle(d.omraade, d.emne, d.nu, d.bliver) : [], vaelg = x.omraade === "produkter" && !d?.slettet;
  const valgte = f.map((y) => y[0]).filter((k) => !fra.includes(k));
  const gem = (alligevel) => h.koer(() => gendan({ data: { id: x.id, emne: d.emne, omraade: d.omraade, felter: vaelg ? valgte : null, version: d.version, alligevel } }), {
    efter: async (r) => {
      if (r.data?.gemt === false) { setRamt(r.data.bookinger); return; }
      await router.invalidate({ sync: true });
      onLuk(d.slettet ? (x.omraade === "produkter" ? "Produktet er hentet tilbage som kladde." : d.ud ? "Indholdet er hentet tilbage og vises på siden." : "Indholdet er hentet tilbage som kladde.") : "Den tidligere udgave er gendannet.");
    },
  });
  return (
    <Vindue titel={x.handling.includes("slettet") ? "Hent tilbage" : "Gendan tidligere udgave"} onLuk={() => onLuk()}>
      <p><b>{navnet(x)}</b><br />Udgaven fra lige før ændringen {tid(x.tid)}.</p>
      {d && f.length === 0 && <p className="a-besked">Der er ikke noget at gendanne. Det ser allerede sådan ud i dag.</p>}
      {d && f.length > 0 && (<>
        {vaelg ? (
          <fieldset className="a-raa a-gendan"><legend>Vælg, hvad der skal føres tilbage</legend>{f.map(([k, navn, a, b]) => (
            <label key={k} className="a-tjek"><input type="checkbox" checked={!fra.includes(k)} onChange={(e) => setFra(e.target.checked ? fra.filter((y) => y !== k) : [...fra, k])} /><span>{navn}: <s>{klip(a)}</s> <span aria-hidden="true">→</span><span className="sr-only"> bliver til </span> {klip(b)}</span></label>
          ))}</fieldset>
        ) : <div className="a-gendan"><p>{d.slettet ? "Det her kommer tilbage:" : "Det her bliver ændret:"}</p><Forskelle liste={f} ny={d.slettet} /></div>}
        <p className="a-graa">{x.omraade === "produkter" ? (d.slettet ? "Produktet bliver en kladde, som du selv offentliggør." : "Ændringen vises på hjemmesiden med det samme, hvis produktet er offentliggjort.") : x.omraade === "aabningstider" ? "Ændringen vises på hjemmesiden med det samme." : d.ud ? "Udgaven vises på hjemmesiden med det samme." : "Udgaven gemmes som kladde. Hjemmesiden ændres ikke, før du offentliggør."} Gendannelsen kommer også i historikken.</p>
      </>)}
      {ramt && <div className="a-advarsel" role="alert"><p><b>{antal(ramt.length, "booking ligger", "bookinger ligger")} uden for åbningstiden.</b> De bliver ikke aflyst, så du skal selv flytte eller aflyse. Intet er gemt endnu.</p><ul className="a-punkter">{ramt.map((b, i) => <li key={i}>{fmtDate(b.dato)} kl. {fmtTime(b.tid)}{b.id && <>, <Link to="/admin/bookinger" search={{ vis: "liste", periode: "alle", id: b.id }} target="_blank">{b.navn}</Link></>}</li>)}</ul></div>}
      <Besked status={h.status} />
      <div className="a-knapper">
        {f.length > 0 && <GemKnap type="button" className={ramt ? "a-knap a-knap--fare" : "a-knap"} venter={h.venter} tekst="Gendanner …" disabled={h.venter || (vaelg && !valgte.length)} onClick={() => gem(!!ramt)}>{ramt ? "Gendan alligevel" : d.slettet ? "Hent tilbage" : "Gendan"}</GemKnap>}
        {!d && h.status && <button type="button" className="a-knap" onClick={hent}>Prøv igen</button>}
        <button type="button" className="a-knap a-knap--let" onClick={() => onLuk()}>{f.length ? "Fortryd" : "Luk"}</button>
      </div>
    </Vindue>
  );
}
