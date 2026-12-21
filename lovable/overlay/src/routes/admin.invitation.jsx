import { useEffect, useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { glemMig } from "@/admin/session";
import { Besked, Felt, KodeFelt, LoginRamme, useHandling } from "@/admin/ui";
import { seInvitation, tagImodInvitation } from "@/lib/admin-fns";

/** Engangskoden står efter # i linket, så den aldrig sendes med i adresser, logfiler eller til andre sider */
export const Route = createFileRoute("/admin/invitation")({ head: () => ({ meta: [{ title: "Din invitation | Knud Pedersen" }] }), component: Invitation });
function Invitation() {
  const router = useRouter();
  const [inv, setInv] = useState(undefined);
  const [f, setF] = useState({ email: "", fornavn: "", efternavn: "", password: "" });
  const h = useHandling();
  const ret = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  useEffect(() => {
    const token = window.location.hash.slice(1);
    if (!token) { setInv(null); return; }
    seInvitation({ data: { token } }).then((i) => { setInv(i && { ...i, token }); if (i) setF((x) => ({ ...x, email: i.email || "", fornavn: i.fornavn || "", efternavn: i.efternavn || "" })); }).catch(() => setInv(null));
  }, []);
  return (
    <LoginRamme titel="Velkommen" venter={inv === undefined || h.venter} tekst={inv === undefined ? "Henter din invitation …" : "Opretter din bruger …"}>
      {inv === null && <p role="alert">Invitationen er udløbet eller allerede brugt. Bed den, der inviterede dig, om en ny.</p>}
      {inv && (
        <form onSubmit={(e) => { e.preventDefault(); h.koer(() => tagImodInvitation({ data: { ...f, token: inv.token } }), { efter: async (r) => { glemMig(); window.history.replaceState(null, "", "/admin/invitation"); await router.navigate({ to: r.videre }); } }); }}>
          <p>Du er inviteret til admin som <b>{inv.rolle}</b>. Vælg selv din adgangskode. Ingen andre kan se den.</p>
          <Felt label="E-mail" type="email" autoComplete="username" required readOnly={!!inv.email} {...ret("email")} />
          <div className="a-to"><Felt label="Fornavn" autoComplete="given-name" required maxLength={80} {...ret("fornavn")} /><Felt label="Efternavn" autoComplete="family-name" maxLength={80} {...ret("efternavn")} /></div>
          <KodeFelt label="Vælg adgangskode" autoComplete="new-password" minLength={12} required hjaelp="Mindst 12 tegn. Tre eller fire tilfældige ord er nemme at huske." {...ret("password")} />
          {inv.tofaktor && <p className="a-graa">Bagefter sætter du tofaktorlogin op. Hav din telefon klar.</p>}
          <Besked status={h.status} />
          <button type="submit" className="a-knap a-knap--bred" disabled={h.venter}>Opret min bruger</button>
        </form>
      )}
    </LoginRamme>
  );
}
