import { useRef, useState } from "react";
import { Link, createFileRoute, useBlocker } from "@tanstack/react-router";
import LogoLoader from "@/components/LogoLoader";
import { hentNed, laesCsv, laesFil, skabelon, tilImport } from "@/admin/csv";
import { FELTNAVNE, antal, feltvaerdi } from "@/admin/navne";
import { kan } from "@/admin/session";
import { Besked, Ingen, data, side } from "@/admin/ui";
import { hentProdukter, produktKald } from "@/lib/produkt-fns";

export const Route = createFileRoute("/admin/_ind/produkter/import")({
  loader: async ({ context }) => (kan(context.mig, "import_eksport", "opret") ? data(await hentProdukter({ data: { side: 1 } })).maerker : null),
  staleTime: 60_000,
  ...side,
  component: Import,
});

const DEL = 50;
const dele = (l) => Array.from({ length: Math.ceil(l.length / DEL) }, (_, i) => l.slice(i * DEL, (i + 1) * DEL));
const send = (l) => l.map(({ linje, id, data: d }) => ({ linje, id, data: d }));

/** 1. Vælg fil  2. Se alle fejl og ændringer  3. Bekræft. Intet gemmes før trin 3 */
function Import() {
  const maerker = Route.useLoaderData();
  const [fil, setFil] = useState(null);
  const [fejl, setFejl] = useState(null);
  const [frem, setFrem] = useState(null); // { done, total, tekst }
  const [plan, setPlan] = useState(null); // { svar: [linje], dele: [{ linjer, facit, klar }] }
  const [faerdig, setFaerdig] = useState(null);
  const input = useRef(null);
  const importerer = frem?.gemmer;
  useBlocker({ shouldBlockFn: () => !!importerer && !window.confirm("Importen er i gang. Vil du forlade siden?"), enableBeforeUnload: () => !!importerer });
  if (!maerker) return <Ingen />;

  const kald = async (args) => { try { return await produktKald({ data: { fn: "adm_produkter_import", args } }); } catch { return { ok: false, fejl: "Der er ikke forbindelse til serveren. Prøv igen." }; } };
  async function kontroller(f) {
    setFejl(null); setPlan(null); setFaerdig(null); setFil(f);
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) { setFejl({ fejl: "Filen må højst fylde 10 MB." }); return; }
    if (/\.xlsx?$/i.test(f.name)) { setFejl({ fejl: "Filen er et Excel-ark. Vælg \"Gem som\" og \"CSV (semikolonsepareret)\" i Excel, og prøv igen." }); return; }
    const t = tilImport(laesCsv(await laesFil(f)), maerker);
    if (t.fejl) { setFejl({ fejl: t.fejl }); return; }
    const gode = t.linjer.filter((l) => !l.fejl), svar = t.linjer.filter((l) => l.fejl), del = [];
    let n = 0;
    setFrem({ done: 0, total: gode.length, tekst: "Kontrollerer filen …" });
    for (const l of dele(gode)) {
      const r = await kald({ p_linjer: send(l), p_udfoer: false });
      if (!r.ok) { setFrem(null); setFejl({ fejl: r.fejl, logind: r.logind }); return; }
      svar.push(...r.data.linjer); del.push({ linjer: l, facit: r.data.facit, klar: false });
      n += l.length; setFrem({ done: n, total: gode.length, tekst: "Kontrollerer filen …" });
    }
    setFrem(null);
    setPlan({ svar: svar.sort((a, b) => a.linje - b.linje), dele: del });
  }
  const med = (p) => p.svar.filter((l) => !l.fejl && Object.keys(l.efter ?? {}).length);
  async function importer() {
    setFejl(null);
    const total = plan.dele.reduce((s, d) => s + d.linjer.length, 0), d2 = plan.dele.map((d) => ({ ...d }));
    let n = d2.filter((d) => d.klar).reduce((s, d) => s + d.linjer.length, 0);
    const vis = () => setFrem({ done: n, total, tekst: "Importerer produkter …", gemmer: true });
    vis();
    for (const d of d2) {
      if (d.klar) continue;
      const r = await kald({ p_linjer: send(d.linjer), p_udfoer: true, p_facit: d.facit });
      if (!r.ok) { setFrem(null); setPlan({ ...plan, dele: d2 }); setFejl({ fejl: `${r.fejl} ${n ? `De første ${n} linjer er importeret. ` : ""}Resten er ikke ændret.`, logind: r.logind }); return; }
      d.klar = true; n += d.linjer.length; vis();
    }
    setFrem(null); setFaerdig({ nye: med(plan).filter((l) => l.ny).length, rettede: med(plan).filter((l) => !l.ny).length }); setPlan(null);
  }
  const fejlLinjer = plan?.svar.filter((l) => l.fejl) ?? [], aendr = plan ? med(plan) : [], nye = aendr.filter((l) => l.ny).length, uaendrede = plan ? plan.svar.length - fejlLinjer.length - aendr.length : 0;
  const vis = (k, v) => (k === "maerke" ? maerker.find((m) => m.slug === v)?.navn ?? v : feltvaerdi(k, v));
  return (
    <>
      <p><Link to="/admin/produkter" className="a-link">Til produkter</Link></p>
      <h1>Importér produkter</h1>
      <section className="a-kort"><h2>1. Vælg en CSV-fil</h2>
        <p>Den nemmeste måde er at eksportere listen, rette filen i Excel og hente den ind igen. Behold kolonnen Id, så vi finder det rigtige produkt.</p>
        <ul className="a-punkter"><li>En tom celle betyder "ingen ændring". Skriv en bindestreg (-) for at tømme et felt.</li><li>Linjer uden Id findes på mærke og reference. Findes produktet ikke, oprettes det som kladde.</li><li>Produkter slettes aldrig, fordi de mangler i filen.</li><li>Billeder tilføjes på det enkelte produkt.</li></ul>
        <div className="a-knapper"><button type="button" className="a-knap" disabled={!!frem} onClick={() => input.current?.click()}>{fil ? "Vælg en anden fil" : "Vælg fil"}</button><button type="button" className="a-knap a-knap--let" onClick={() => hentNed("skabelon-produkter.csv", skabelon())}>Hent skabelon</button></div>
        <input ref={input} type="file" accept=".csv,text/csv" hidden onChange={(e) => { const f = e.target.files[0]; e.target.value = ""; if (f) kontroller(f); }} />
        {fil && <p className="a-graa">Valgt fil: {fil.name}</p>}
        <Besked status={fejl} />
        {fejl && !frem && (plan?.dele.some((d) => d.klar) ? <button type="button" className="a-knap" onClick={importer}>Prøv igen med resten</button> : fil && <button type="button" className="a-knap a-knap--let" onClick={() => kontroller(fil)}>Prøv igen</button>)}
        {frem && <div className="a-slip__sender"><LogoLoader size="m" text={frem.tekst} delay={0} progress={{ done: frem.done, total: frem.total, unit: "linjer" }} /><progress max={frem.total || 1} value={frem.done} aria-label={frem.tekst} /></div>}
        {faerdig && <p className="a-besked a-besked--ok" role="status">Importen er færdig: {antal(faerdig.rettede, "produkt er rettet", "produkter er rettet")} og {antal(faerdig.nye, "nyt er oprettet", "nye er oprettet")}. <Link to="/admin/produkter">Se produkter</Link></p>}
      </section>
      {plan && !importerer && (
        <section className="a-kort" aria-labelledby="kontrol"><h2 id="kontrol">2. Kontrollér ændringerne</h2>
          <p role="status"><b>{antal(aendr.length - nye, "produkt rettes", "produkter rettes")}, {antal(nye, "nyt oprettes", "nye oprettes")} og {antal(uaendrede, "er uændret", "er uændrede")}.</b> Intet er gemt endnu.</p>
          {fejlLinjer.length > 0 && (
            <div className="a-besked a-besked--fejl"><p><b>{antal(fejlLinjer.length, "linje har en fejl", "linjer har fejl")} og bliver sprunget over.</b> Ret filen, og vælg den igen, hvis de skal med.</p>
              <ul className="a-punkter">{fejlLinjer.slice(0, 200).map((l) => <li key={l.linje}>Linje {l.linje}{l.navn && `, ${l.navn}`}: {l.fejl}</li>)}</ul></div>
          )}
          {aendr.length > 0 && (
            <div className="a-tabel a-tabel--hoej"><table className="a-foerefter"><thead><tr><th>Linje</th><th>Produkt</th><th>Ændringer</th></tr></thead>
              <tbody>{aendr.slice(0, 1000).map((l) => <tr key={l.linje}><td>{l.linje}</td><th scope="row">{l.navn || "Uden navn"}{l.ny && <em className="a-maerkat">Nyt</em>}</th>
                <td><ul>{Object.keys(l.efter).filter((k) => FELTNAVNE[k]).map((k) => <li key={k}>{FELTNAVNE[k]}: {!l.ny && <><s>{vis(k, l.foer[k])}</s> → </>}<b>{vis(k, l.efter[k]).slice(0, 200)}</b></li>)}</ul></td></tr>)}</tbody></table>
              {aendr.length > 1000 && <p>De første 1.000 ændringer vises.</p>}</div>
          )}
          <h2>3. Bekræft</h2>
          <div className="a-knapper"><button type="button" className="a-knap" disabled={!aendr.length || !!frem} onClick={importer}>{aendr.length ? `Importér ${antal(aendr.length, "ændret produkt", "ændrede produkter")}` : "Der er intet at importere"}</button><button type="button" className="a-knap a-knap--let" onClick={() => { setPlan(null); setFil(null); setFejl(null); }}>Fortryd</button></div>
        </section>
      )}
    </>
  );
}
