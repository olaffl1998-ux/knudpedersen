import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { adminKald, eksporter } from "@/lib/admin-fns";
import { hentNed } from "./csv";
import { idag, tid } from "./navne";
import { glemMig, kan } from "./session";
import { Besked, Felt, GemKnap, Ingen, Vindue, useHandling } from "./ui";

const STATUS = ["Ny", "I gang", "Afsluttet"];
const omraade = (x) => `henvendelser_${/(service|reparation|repair)/i.test(x.purpose || "") ? "service" : "salg"}`;

/** Henvendelser uden mødetid. Databasen sender kun de rækker, rollen må se */
export default function Indbakke({ mig, raekker }) {
  const [filter, setFilter] = useState("Ny");
  const [valgt, setValgt] = useState(null);
  const eks = useHandling();
  if (!mig.maaSeHenvendelser) return <Ingen />;
  const maaEks = kan(mig, "henvendelser_salg", "eksporter") || kan(mig, "henvendelser_service", "eksporter");
  const vis = raekker.filter((x) => filter === "Alle" || x.status === filter);
  const hent = () => eks.koer(() => eksporter({ data: { type: "Besked" } }), { ok: "Filen er hentet. Slet den igen, når du ikke skal bruge den.", efter: (r) => hentNed(`henvendelser-${idag()}.csv`, r.csv) });
  return (
    <>
      <div className="a-top"><h1>Henvendelser</h1>{maaEks && <GemKnap type="button" className="a-knap a-knap--let" venter={eks.venter} tekst="Henter …" onClick={hent}>Eksportér til Excel</GemKnap>}</div>
      <Besked status={eks.status} />
      <div className="a-filtre" role="group" aria-label="Vis status">{[...STATUS, "Alle"].map((s) => <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)}>{s} <span>{s === "Alle" ? raekker.length : raekker.filter((x) => x.status === s).length}</span></button>)}</div>
      {vis.length === 0 ? <p className="a-kort a-tom">{filter === "Ny" ? "Du er helt ajour." : "Der er ingen at vise."}</p> : (
        <ul className="a-raekker">{vis.map((x) => (
          <li key={x.id}><button type="button" onClick={() => setValgt(x)}>
            <span><b>{x.name}</b><small>{[x.purpose || x.subject, x.brand].filter(Boolean).join(" · ") || "Uden emne"}</small></span>
            <span>{tid(x.created_at)}</span>
            <span className={`a-status a-status--${x.status === "Ny" ? "ny" : "x"}`}>{x.status}</span>
          </button></li>
        ))}</ul>
      )}
      {valgt && <Detalje x={valgt} mig={mig} onLuk={() => setValgt(null)} />}
    </>
  );
}

function Detalje({ x, mig, onLuk }) {
  const router = useRouter();
  const [f, setF] = useState({ status: x.status, note: x.note || "" });
  const [slet, setSlet] = useState(false);
  const h = useHandling();
  const o = omraade(x);
  const maa = kan(mig, o, "rediger");
  const ret = (k) => ({ value: f[k], disabled: !maa, onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const faerdig = async () => { glemMig(); await router.invalidate(); onLuk(); };
  const gem = () => h.koer(() => adminKald({ data: { fn: "adm_henvendelse_opdater", args: { p_id: x.id, p_status: f.status, p_note: f.note } } }), { ok: "Ændringerne er gemt.", efter: faerdig });
  return (
    <Vindue titel={x.name} onLuk={onLuk}>
      <dl className="a-data">
        <dt>Telefon</dt><dd>{x.phone ? <a href={`tel:${x.phone.replace(/[^\d+]/g, "")}`}>{x.phone}</a> : "Ikke oplyst"}</dd>
        <dt>E-mail</dt><dd><a href={`mailto:${x.email}`}>{x.email}</a></dd>
        {x.purpose && <><dt>Formål</dt><dd>{x.purpose}</dd></>}
        {(x.brand || x.subject) && <><dt>Om</dt><dd>{[x.subject, x.brand].filter(Boolean).join(" · ")}</dd></>}
        <dt>Modtaget</dt><dd>{tid(x.created_at)}</dd>
        {x.message && <><dt>Besked</dt><dd className="a-tekst">{x.message}</dd></>}
      </dl>
      <form onSubmit={(e) => { e.preventDefault(); gem(); }}>
        <Felt som="select" label="Status" {...ret("status")}>{[...new Set([...STATUS, x.status])].map((s) => <option key={s}>{s}</option>)}</Felt>
        <Felt som="textarea" label="Intern note" hjaelp="Kun personalet kan se noten." rows={3} maxLength={4000} {...ret("note")} />
        <Besked status={h.status} />
        <div className="a-knapper">
          {maa && <GemKnap venter={h.venter}>Gem</GemKnap>}
          <button type="button" className="a-knap a-knap--let" onClick={onLuk}>Luk</button>
          {kan(mig, o, "slet") && !slet && <button type="button" className="a-link a-link--fare" onClick={() => setSlet(true)}>Slet</button>}
        </div>
        {slet && <SletForAltid id={x.id} h={h} efter={faerdig} onFortryd={() => setSlet(false)} />}
      </form>
    </Vindue>
  );
}
export const SletForAltid = ({ id, h, efter, onFortryd }) => (
  <div className="a-advarsel" role="alert"><p>Oplysningerne slettes for altid og kan ikke hentes tilbage.</p><div className="a-knapper"><button type="button" className="a-knap a-knap--fare" disabled={h.venter} onClick={() => h.koer(() => adminKald({ data: { fn: "adm_henvendelse_slet", args: { p_id: id } } }), { ok: "Slettet.", efter })}>Slet for altid</button><button type="button" className="a-knap a-knap--let" onClick={onFortryd}>Behold</button></div></div>
);
