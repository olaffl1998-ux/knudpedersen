import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Besked, Felt, LoginRamme, useHandling } from "@/admin/ui";
import { glemtAdgangskode } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/glemt-adgangskode")({ head: () => ({ meta: [{ title: "Glemt adgangskode | Knud Pedersen" }] }), component: Glemt });
function Glemt() {
  const [email, setEmail] = useState("");
  const [sendt, setSendt] = useState(false);
  const h = useHandling();
  return (
    <LoginRamme titel="Glemt adgangskode" venter={h.venter} tekst="Sender …">
      {sendt ? <p role="status">Hvis e-mailen er oprettet som bruger, er der sendt et link til den. Linket virker i en time. Kig også i uønsket post.</p> : (
        <form onSubmit={(e) => { e.preventDefault(); h.koer(() => glemtAdgangskode({ data: { email } }), { efter: () => setSendt(true) }); }}>
          <p>Skriv din e-mail, så sender vi et link til at vælge en ny adgangskode.</p>
          <Felt label="E-mail" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Besked status={h.status} />
          <button type="submit" className="a-knap a-knap--bred" disabled={h.venter}>Send link</button>
        </form>
      )}
      <Link to="/admin/login" className="a-link">Tilbage til login</Link>
    </LoginRamme>
  );
}
