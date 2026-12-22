import { useEffect, useRef, useState } from "react";
import { Link, createFileRoute, useBlocker, useNavigate, useRouter } from "@tanstack/react-router";
import EtBillede from "@/admin/EtBillede";
import Forhaandsvisning, { visUgemt } from "@/admin/Forhaandsvisning";
import { TYPER, manglerEngelsk, status, titel } from "@/admin/indholdstyper";
import { idag, tid } from "@/admin/navne";
import { kan } from "@/admin/session";
import { Besked, Felt, GemKnap, Ingen, Vindue, data, side, useHandling } from "@/admin/ui";
import { announce } from "@/lib/announce";
import { fjernIndhold, flytIndhold, gemIndhold, hentIndholdListe, sletIndhold } from "@/lib/indhold-fns";

const maaSe = (mig, t) => (TYPER[t].omraade ? kan(mig, TYPER[t].omraade) : mig.fuld);
const mine = (mig) => Object.keys(TYPER).filter((t) => maaSe(mig, t));

/** Alt indhold, der kan rettes: listen for én slags ad gangen, og en formular med kladde, forhåndsvisning og offentliggørelse */
export const Route = createFileRoute("/admin/_ind/indhold")({
  validateSearch: (s) => ({ ...(Object.hasOwn(TYPER, String(s.type)) ? { type: s.type } : {}), ...(/^(ny|[0-9a-f-]{36})$/.test(s.id || "") ? { id: s.id } : {}) }),
  loaderDeps: ({ search }) => ({ type: search.type }),
  loader: async ({ context, deps }) => {
    const t = deps.type ?? mine(context.mig)[0];
    return t && maaSe(context.mig, t) ? data(await hentIndholdListe({ data: { type: t } })) : null;
  },
  staleTime: 0,
  ...side,
  component: Indhold,
});

function Indhold() {
  const { mig } = Route.useRouteContext();
  const d = Route.useLoaderData();
  const { id } = Route.useSearch();
  const netop = useRef(null); // kvitteringen, når noget nyt er gemt og får sin egen adresse
  if (!d) return <Ingen />;
  const r = id && id !== "ny" ? d.raekker.find((x) => x.id === id) : null;
  if (id === "ny" ? d.maa.opret : r) return <Rediger key={`${d.type}${id}`} d={d} r={r} netop={netop} />;
  const T = TYPER[d.type];
  return (
    <>
      <h1>Indhold</h1>
      <nav className="a-filtre" aria-label="Slags indhold">{mine(mig).map((t) => <Link key={t} to="/admin/indhold" search={{ type: t }} className="a-fane" aria-current={t === d.type ? "page" : undefined}>{TYPER[t].navn}</Link>)}</nav>
      <section className="a-kort" aria-labelledby="ih">
        <div className="a-top"><h2 id="ih">{T.navn}</h2>{d.maa.opret && <Link to="/admin/indhold" search={{ type: d.type, id: "ny" }} className="a-knap">{T.ny}</Link>}</div>
        <p>{T.om}</p>
        {id && <p className="a-besked a-besked--afvig">Det, du ledte efter, findes ikke mere.</p>}
        {!d.maa.rediger && <p className="a-besked">{d.maa.tekster ? "Du kan rette teksterne om medarbejderne." : "Din rolle kan se indholdet, men ikke rette det."}</p>}
        <Liste d={d} />
      </section>
      <p className="a-graa">Rolex-sektionernes tekster, billeder og design er låst for alle, fordi ændringer skal godkendes af Rolex.</p>
    </>
  );
}

function Liste({ d }) {
  const router = useRouter();
  const h = useHandling();
  const flyt = TYPER[d.type].raekke && d.maa.rediger && d.maa.offentliggoer && d.raekker.length > 1;
  if (!d.raekker.length) return <p className="a-graa">Der er ikke noget her endnu.</p>;
  const skub = (i, n) => {
    const ids = d.raekker.map((x) => x.id);
    ids.splice(i + n, 0, ids.splice(i, 1)[0]);
    h.koer(() => flytIndhold({ data: { type: d.type, ids } }), { efter: async () => { await router.invalidate({ sync: true }); announce(`${titel(d.type, d.raekker[i].kladde)} er nu nummer ${i + n + 1}`); } });
  };
  return (
    <>
      <Besked status={h.status} />
      <ol className="a-indholdsliste">{d.raekker.map((r, i) => {
        const [s, farve] = status(d.type, r), en = manglerEngelsk(d.type, r.kladde), navn = titel(d.type, r.kladde);
        return (
          <li key={r.id}>
            <Link to="/admin/indhold" search={{ type: d.type, id: r.id }}>
              <span className="a-bryd"><b>{navn}</b>{en.length > 0 && <small>Mangler engelsk: {en.join(", ")}</small>}</span>
              <span className={`a-status a-status--${farve}`}>{s}</span>
            </Link>
            {flyt && <span className="a-indholdsliste__flyt"><button type="button" className="a-link" disabled={i === 0 || h.venter} aria-label={`Flyt ${navn} op`} onClick={() => skub(i, -1)}>↑</button><button type="button" className="a-link" disabled={i === d.raekker.length - 1 || h.venter} aria-label={`Flyt ${navn} ned`} onClick={() => skub(i, 1)}>↓</button></span>}
          </li>
        );
      })}</ol>
    </>
  );
}

const tilForm = (t, k) => Object.fromEntries(TYPER[t].felter.map(([n]) => [n, k?.[n] === null || k?.[n] === undefined ? "" : String(k[n])]));
function Rediger({ d, r, netop }) {
  const T = TYPER[d.type], ny = !r;
  const router = useRouter();
  const gaa = useNavigate();
  const [start, setStart] = useState(() => tilForm(d.type, r?.kladde ?? (d.type === "nyhed" || d.type === "besked" ? { dato: idag(), start: idag() } : null)));
  const [f, setF] = useState(start);
  const [version, setVersion] = useState(r?.version ?? null);
  const [sender, setSender] = useState(0);
  const [vis, setVis] = useState(false);
  const [spoerg, setSpoerg] = useState(null); // "engelsk", "fjern" eller "slet"
  const gem = useHandling(), h = useHandling();
  const forlader = useRef(false);
  useEffect(() => { if (r && netop.current) { gem.setStatus({ ok: netop.current }); netop.current = null; } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const rettet = T.felter.some(([k]) => f[k] !== start[k]);
  const ugemt = rettet || sender > 0;
  const spaerre = useBlocker({ shouldBlockFn: () => ugemt && !forlader.current, enableBeforeUnload: () => ugemt && !forlader.current, withResolver: true });
  // Efter en gemt ændring hentes indholdet igen, og formularen følger med, når der ikke er noget ugemt
  useEffect(() => { if (!r || r.version === version) return; const n = tilForm(d.type, r.kladde); if (!ugemt) setF(n); setStart(n); setVersion(r.version); }, [r]); // eslint-disable-line react-hooks/exhaustive-deps
  const maaFelt = (k) => (ny ? d.maa.opret : d.maa.rediger || (d.maa.tekster && k.startsWith("tekst_")));
  const maaGemme = ny || d.maa.rediger || d.maa.tekster, maaUd = d.maa.offentliggoer && (d.maa.rediger || !!r?.offentlig);
  const saet = (k, v) => { gem.setStatus(null); setF((x) => ({ ...x, [k]: v })); };
  const mangler = manglerEngelsk(d.type, f);
  const felter = () => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim() || null]));
  const gemNu = (ud) => {
    setSpoerg(null);
    const ok = ud ? "Det er offentliggjort og vises nu på hjemmesiden." : r?.offentlig ? "Kladden er gemt. Hjemmesiden viser stadig den gamle udgave, indtil du offentliggør." : "Kladden er gemt. Den vises ikke på hjemmesiden, før du offentliggør.";
    return gem.koer(() => gemIndhold({ data: { type: d.type, id: r?.id ?? null, felter: felter(), version, ud } }), {
      ok,
      efter: async (x) => {
        setStart(f);
        if (ny) { netop.current = ok; forlader.current = true; await gaa({ to: "/admin/indhold", search: { type: d.type, id: x.data }, replace: true }); }
        await router.invalidate({ sync: true });
      },
    });
  };
  const tilListen = async () => { forlader.current = true; await gaa({ to: "/admin/indhold", search: { type: d.type } }); await router.invalidate({ sync: true }); };
  const visNu = () => {
    // Listen, som den ser ud på siden, med denne udgave på sin plads
    const denne = { ...felter(), id: r?.id ?? "ny" }, andre = d.raekker.filter((x) => x.offentlig || x.id === r?.id).map((x) => (x.id === r?.id ? denne : { ...x.offentlig, id: x.id }));
    visUgemt({ type: d.type, denne, liste: andre.some((x) => x.id === denne.id) ? andre : [...andre, denne], lager: d.lager });
    setVis(true);
  };
  return (
    <>
      <p><Link to="/admin/indhold" search={{ type: d.type }} className="a-link">Til {T.navn.toLowerCase()}</Link></p>
      <h1>{ny ? T.ny : titel(d.type, r.kladde)}</h1>
      {!ny && <p className="a-produkt__meta"><span className={`a-status a-status--${status(d.type, r)[1]}`}>{status(d.type, r)[0]}</span><span className="a-graa">Sidst rettet {tid(r.aendret)}{r.af && ` af ${r.af}`}</span></p>}
      {!maaGemme && <p className="a-besked">Din rolle kan se indholdet, men ikke rette det.</p>}
      {maaGemme && !ny && !d.maa.rediger && <p className="a-besked">Du kan rette teksten om medarbejderen. Resten kan du kun se.</p>}
      <form id="indholdsform" className="a-kort" noValidate onSubmit={(e) => { e.preventDefault(); gemNu(false); }}>
        <fieldset className="a-raa a-to" disabled={gem.venter}>
          {T.felter.map(([k, label, o]) => (
            <div key={k} className={o.halv ? undefined : "a-hel"}>
              {o.type === "billede" ? <EtBillede label={label} hjaelp={o.hjaelp} vaerdi={f[k]} onRet={(v) => saet(k, v)} lager={d.lager} maa={maaFelt(k) && d.maa.billeder} onSender={(til) => setSender((n) => n + (til ? 1 : -1))} />
                : <Felt som={o.lang ? "textarea" : undefined} rows={o.lang} label={label} type={o.type} inputMode={o.tal ? "numeric" : undefined} maxLength={o.type ? undefined : o.maks} readOnly={!maaFelt(k)} autoComplete="off"
                  hjaelp={o.hjaelp || (o.maks && f[k].length > o.maks * 0.8 ? `${f[k].length} af ${o.maks} tegn` : undefined)} value={f[k]} onChange={(e) => saet(k, e.target.value)} />}
            </div>
          ))}
        </fieldset>
        {mangler.length > 0 && <p className="a-besked a-besked--afvig" role="status"><b>Den engelske tekst mangler</b> til {mangler.join(", ")}. De engelske sider viser den danske, indtil den er skrevet.</p>}
      </form>
      <div className="a-gemlinje">
        <Besked status={gem.status} />
        <div className="a-knapper">
          {maaGemme && <GemKnap form="indholdsform" venter={gem.venter} className="a-knap a-knap--let" disabled={gem.venter || sender > 0 || (!ny && !rettet)}>Gem kladde</GemKnap>}
          <button type="button" className="a-knap a-knap--let" onClick={visNu}>Forhåndsvis</button>
          {maaUd && <button type="button" className="a-knap" disabled={gem.venter || sender > 0 || (!!r?.offentlig && !rettet && JSON.stringify(r.offentlig) === JSON.stringify(r.kladde))} onClick={() => (mangler.length ? setSpoerg("engelsk") : gemNu(true))}>Offentliggør</button>}
          {!gem.venter && ugemt && <span className="a-graa" role="status">{sender ? "Billedet sendes" : "Ikke gemt endnu"}</span>}
        </div>
      </div>
      {!ny && ((r.offentlig && d.maa.offentliggoer && d.maa.rediger) || (!r.offentlig && d.maa.opret)) && (
        <section className="a-kort" aria-labelledby="fl"><h2 id="fl">Flere handlinger</h2>
          <div className="a-knapper">{r.offentlig ? <button type="button" className="a-knap a-knap--let" disabled={h.venter || rettet} onClick={() => setSpoerg("fjern")}>Fjern fra hjemmesiden</button> : <button type="button" className="a-knap a-knap--fare" disabled={h.venter} onClick={() => setSpoerg("slet")}>Slet kladden</button>}</div>
          <Besked status={h.status} />
        </section>
      )}
      {vis && <Forhaandsvisning titel={T.en} onLuk={() => setVis(false)} />}
      {spoerg === "engelsk" && (
        <Vindue titel="Den engelske tekst mangler" onLuk={() => setSpoerg(null)}>
          <p>Der mangler engelsk til {mangler.join(", ")}. De engelske sider viser den danske tekst, indtil den er skrevet.</p>
          <div className="a-knapper"><button type="button" className="a-knap" autoFocus onClick={() => setSpoerg(null)}>Skriv den engelske tekst</button><button type="button" className="a-knap a-knap--let" onClick={() => gemNu(true)}>Offentliggør alligevel</button></div>
        </Vindue>
      )}
      {spoerg === "fjern" && (
        <Vindue titel="Fjern fra hjemmesiden?" onLuk={() => setSpoerg(null)}>
          <p>Kunderne kan ikke se det mere. Det bliver liggende her som kladde og kan offentliggøres igen.</p>
          <div className="a-knapper"><button type="button" className="a-knap" onClick={() => { setSpoerg(null); h.koer(() => fjernIndhold({ data: { id: r.id, version } }), { ok: "Det er fjernet fra hjemmesiden.", efter: () => router.invalidate({ sync: true }) }); }}>Fjern fra hjemmesiden</button><button type="button" className="a-knap a-knap--let" onClick={() => setSpoerg(null)}>Fortryd</button></div>
        </Vindue>
      )}
      {spoerg === "slet" && (
        <Vindue titel="Slet kladden?" onLuk={() => setSpoerg(null)}>
          <p>{`"${titel(d.type, r.kladde)}" forsvinder fra listen.`}</p>
          <div className="a-knapper"><button type="button" className="a-knap a-knap--fare" onClick={() => { setSpoerg(null); h.koer(() => sletIndhold({ data: { id: r.id, version } }), { efter: tilListen }); }}>Slet</button><button type="button" className="a-knap a-knap--let" onClick={() => setSpoerg(null)}>Fortryd</button></div>
        </Vindue>
      )}
      {spaerre.status === "blocked" && (
        <Vindue titel="Gem først?" onLuk={spaerre.reset}>
          <p>{sender ? "Billedet er ikke sendt færdigt." : "Du har rettelser, der ikke er gemt."} Hvis du forlader siden, går det tabt.</p>
          <div className="a-knapper"><button type="button" className="a-knap" autoFocus onClick={spaerre.reset}>Bliv på siden</button><button type="button" className="a-knap a-knap--let" onClick={spaerre.proceed}>Forlad uden at gemme</button></div>
        </Vindue>
      )}
    </>
  );
}
