import { useState } from "react";
import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { hentNed } from "@/admin/csv";
import { antal, dag, idag, tid } from "@/admin/navne";
import { Besked, Felt, GemKnap, Ingen, Vindue, data, side, useHandling } from "@/admin/ui";
import { eksporterPerson, hentSletEfter, saetSletEfter, sletPerson, soegPerson } from "@/lib/afslutning-fns";

export const Route = createFileRoute("/admin/_ind/persondata")({
  loader: async ({ context }) => (context.mig.fuld ? data(await hentSletEfter()) : null),
  staleTime: 0,
  ...side,
  component: Persondata,
});

/** Kun CEO og Digital Arkitekt. Søgningen står aldrig i adressen, fordi den indeholder kundens e-mail eller telefon */
function Persondata() {
  const auto = Route.useLoaderData();
  const [q, setQ] = useState("");
  const [d, setD] = useState(null); // { soeg, raekker, … }
  const [slet, setSlet] = useState(false);
  const h = useHandling(), eks = useHandling();
  if (!auto) return <Ingen />;
  const soeg = (x) => { eks.setStatus(null); setD(null); return h.koer(() => soegPerson({ data: { soeg: x } }), { efter: (r) => setD({ ...r.data, soeg: x }) }); };
  const findes = d && (d.raekker.length > 0 || d.nyhedsbrev.length > 0 || d.mails > 0);
  // Andre e-mails og numre, kunden har brugt. Samme nummer skrevet på to måder tælles kun én gang
  const noegle = (x) => (x.includes("@") ? x.toLowerCase() : x.replace(/\D/g, "").slice(-8));
  const andre = d ? [...new Map([...d.emails, ...d.telefoner].map((x) => [noegle(x), x])).entries()].filter(([k]) => k && k !== noegle(d.soeg)).map(([, x]) => x) : [];
  return (
    <>
      <h1>Persondata</h1>
      <p>Find alt, der er gemt om en kunde, giv kunden en kopi, eller slet det. Hvert opslag kommer i loggen uden kundens navn.</p>
      <form className="a-kort" onSubmit={(e) => { e.preventDefault(); if (q.trim()) soeg(q.trim()); }}>
        <h2>Find en kunde</h2>
        <Felt label="Kundens hele e-mail eller telefonnummer" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={200} required value={q} onChange={(e) => setQ(e.target.value)} hjaelp="Har kunden brugt flere, så søg på dem én ad gangen." />
        <Besked status={h.status} />
        <div className="a-knapper"><GemKnap venter={h.venter} tekst="Søger …">Søg</GemKnap></div>
      </form>
      {d && !findes && <p className="a-kort a-tom" role="status">Der er ikke gemt noget om {d.soeg}.</p>}
      {d && findes && (
        <section className="a-kort" aria-labelledby="fundet"><h2 id="fundet">Det er gemt om {d.soeg}</h2>
          <p role="status">{antal(d.raekker.filter((x) => x.mode === "Booking").length, "booking", "bookinger")}, {antal(d.raekker.filter((x) => x.mode !== "Booking").length, "henvendelse", "henvendelser")}{d.nyhedsbrev.length > 0 ? ", tilmeldt nyhedsbrevet" : ""} og {antal(d.mails, "mail", "mails")} i mailoversigten.</p>
          {andre.length > 0 && <div className="a-besked"><p>Kunden har også brugt:</p><ul className="a-punkter">{andre.map((x) => <li key={x}><button type="button" className="a-link" onClick={() => { setQ(x); soeg(x); }}>Søg på {x}</button></li>)}</ul></div>}
          <ul className="a-liste">{d.raekker.map((x) => (
            <li key={x.id}><span className="a-bryd"><b>{x.mode === "Booking" ? `Booking ${dag(x.dato)} kl. ${(x.tid || "").replace(":", ".")}` : x.type || "Henvendelse"}</b><small>{[...new Set([x.navn, x.emne, x.produkt, x.maerke].filter(Boolean))].join(" · ")}</small><small>Modtaget {tid(x.modtaget)} · {x.status}</small>{x.besked && <small>Besked: {x.besked.length > 200 ? `${x.besked.slice(0, 200)} …` : x.besked}</small>}{x.note && <small>Intern note: {x.note.length > 200 ? `${x.note.slice(0, 200)} …` : x.note}</small>}</span>
              {x.mode === "Booking" ? <Link to="/admin/bookinger" search={{ vis: "liste", periode: "alle", id: x.id }}>Åbn</Link> : <Link to="/admin/henvendelser" search={{ id: x.id }}>Åbn</Link>}</li>
          ))}</ul>
          <Besked status={eks.status} />
          <div className="a-knapper">
            <GemKnap type="button" className="a-knap a-knap--let" venter={eks.venter} tekst="Henter …" onClick={() => eks.koer(() => eksporterPerson({ data: { soeg: d.soeg } }), { ok: "Filen er hentet. Den kan åbnes i Excel. Slet den fra computeren, når kunden har fået den.", efter: (r) => hentNed(`kundedata-${idag()}.csv`, r.csv) })}>Hent en kopi til kunden</GemKnap>
            <button type="button" className="a-knap a-knap--fare" onClick={() => setSlet(true)}>Slet eller anonymisér</button>
          </div>
        </section>
      )}
      {slet && <Slet d={d} onLuk={(t) => { setSlet(false); if (t) { setD(null); setQ(""); h.setStatus({ ok: t }); } }} />}
      <Automatisk key={JSON.stringify(auto.maaneder)} auto={auto} />
    </>
  );
}

function Slet({ d, onLuk }) {
  const h = useHandling();
  const [maade, setMaade] = useState("anonym");
  const [grund, setGrund] = useState("");
  return (
    <Vindue titel="Slet eller anonymisér kunden" onLuk={() => onLuk()}>
      <form onSubmit={(e) => { e.preventDefault(); h.koer(() => sletPerson({ data: { soeg: d.soeg, slet: maade === "slet", grund, antal: d.raekker.length } }), { efter: () => onLuk(maade === "slet" ? "Kundens oplysninger er slettet." : "Kunden er anonymiseret.") }); }}>
        {d.kommende > 0 ? <p className="a-besked a-besked--fejl">Kunden har {antal(d.kommende, "kommende booking", "kommende bookinger")}. Aflys først, og kom så tilbage hertil.</p> : (<>
          <p>Det gælder {antal(d.raekker.length, "booking eller henvendelse", "bookinger og henvendelser")}. Det kan ikke fortrydes. En tilmelding til nyhedsbrevet slettes i begge tilfælde.</p>
          <fieldset className="a-raa a-gendan"><legend>Vælg</legend>
            <label className="a-tjek"><input type="radio" name="maade" checked={maade === "anonym"} onChange={() => setMaade("anonym")} /><span><b>Anonymisér</b><br />Navn, e-mail, telefon, beskeder og noter fjernes. Dato og formål bliver, så statistikken passer.</span></label>
            <label className="a-tjek"><input type="radio" name="maade" checked={maade === "slet"} onChange={() => setMaade("slet")} /><span><b>Slet alt</b><br />Bookinger og henvendelser forsvinder helt.</span></label>
          </fieldset>
          <Felt label="Begrundelse" required minLength={5} maxLength={300} value={grund} onChange={(e) => setGrund(e.target.value)} hjaelp="Fx: Kunden har bedt om det. Skriv ikke kundens navn, for begrundelsen bliver i loggen." />
        </>)}
        <Besked status={h.status} />
        <div className="a-knapper">{!d.kommende && <GemKnap className="a-knap a-knap--fare" venter={h.venter} tekst={maade === "slet" ? "Sletter …" : "Anonymiserer …"}>{maade === "slet" ? "Slet for altid" : "Anonymisér"}</GemKnap>}<button type="button" className="a-knap a-knap--let" onClick={() => onLuk()}>Fortryd</button></div>
      </form>
    </Vindue>
  );
}

function Automatisk({ auto }) {
  const router = useRouter();
  const h = useHandling();
  const nu = auto.maaneder ? String(auto.maaneder) : "";
  const [m, setM] = useState(nu);
  const n = m ? auto.antal[m] : 0;
  return (
    <form className="a-kort" onSubmit={(e) => { e.preventDefault(); h.koer(() => saetSletEfter({ data: { maaneder: m ? Number(m) : null } }), { ok: m ? `Gemt. Afsluttede bookinger og henvendelser slettes efter ${m} måneder.` : "Automatisk sletning er slået fra.", efter: () => router.invalidate({ sync: true }) }); }}>
      <h2>Slet automatisk</h2>
      <p>Bookinger, der er gennemført, aflyst eller udeblevet, og henvendelser, der er besvaret, lukket eller spam, kan slettes af sig selv. Alt, der stadig er i gang, bliver.</p>
      <Felt som="select" label="Slet automatisk efter" value={m} onChange={(e) => setM(e.target.value)}><option value="">Slået fra</option>{[3, 6, 12, 18, 24, 36, 60].map((x) => <option key={x} value={x}>{x} måneder</option>)}</Felt>
      {m && m !== nu && <div className="a-advarsel" role="status"><p>{n > 0 ? <><b>{antal(n, "booking eller henvendelse", "bookinger og henvendelser")} er allerede ældre end {m} måneder.</b> De slettes for altid inden for et døgn, når du gemmer.</> : `Der er ingen, som er ældre end ${m} måneder lige nu. Når du gemmer, slettes de for altid, når de når den alder.`}</p></div>}
      {auto.sidst && <p className="a-graa">Sidst kørt {tid(auto.sidst.tid)}: {antal(auto.sidst.antal, "slettet", "slettet")}.</p>}
      <Besked status={h.status} />
      <div className="a-knapper"><GemKnap venter={h.venter} disabled={h.venter || m === nu}>Gem</GemKnap></div>
    </form>
  );
}
