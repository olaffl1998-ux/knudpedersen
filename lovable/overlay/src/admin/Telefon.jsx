import { useState } from "react";
import { bekraeftKode, tilfoejTelefon } from "@/lib/admin-fns";
import { Besked, EngangsKode, Felt, GemKnap, useHandling } from "./ui";

/** Tilføjer en telefon til tofaktorlogin: navn, QR-kode med butikkens skjold og kontrol af den første kode */
export default function Telefon({ onFaerdig, knap = "Vis QR-kode" }) {
  const [navn, setNavn] = useState("Min telefon");
  const [qr, setQr] = useState(null);
  const [kode, setKode] = useState("");
  const [tast, setTast] = useState(false);
  const h = useHandling();
  if (!qr) return (
    <form onSubmit={(e) => { e.preventDefault(); h.koer(() => tilfoejTelefon({ data: { navn } }), { efter: setQr }); }}>
      <Felt label="Navn på telefonen" hjaelp="Så kan du kende den igen, fx Min iPhone." required maxLength={40} value={navn} onChange={(e) => setNavn(e.target.value)} />
      <Besked status={h.status} />
      <GemKnap venter={h.venter} tekst="Laver din QR-kode …">{knap}</GemKnap>
    </form>
  );
  return (
    <form onSubmit={(e) => { e.preventDefault(); h.koer(() => bekraeftKode({ data: { kode, id: qr.id } }), { efter: onFaerdig }); }}>
      <ol className="a-trin">
        <li>Åbn en kode-app på telefonen, fx Google Authenticator, Microsoft Authenticator eller Adgangskoder på iPhone.</li>
        <li>Vælg at tilføje en konto, og scan QR-koden.</li>
        <li>Skriv den kode på seks cifre, som appen viser.</li>
      </ol>
      {/* QR-koden er tegnet på vores egen server og indeholder ingen tekst fra brugere */}
      <div className="a-qr" role="img" aria-label="QR-kode til din kode-app. Brug knappen herunder, hvis du ikke kan scanne den." dangerouslySetInnerHTML={{ __html: qr.qr }} />
      <button type="button" className="a-link" aria-expanded={tast} onClick={() => setTast(!tast)}>Kan du ikke scanne koden?</button>
      {tast && <p className="a-noegle">Vælg "Indtast nøgle" i appen, og skriv:<br /><code>{qr.hemmelig.match(/.{1,4}/g).join(" ")}</code></p>}
      <EngangsKode required value={kode} onChange={(e) => setKode(e.target.value)} />
      <Besked status={h.status} />
      <GemKnap venter={h.venter} tekst="Kontrollerer koden …">Bekræft koden</GemKnap>
    </form>
  );
}
