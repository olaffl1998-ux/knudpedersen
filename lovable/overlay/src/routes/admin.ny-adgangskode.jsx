import { useEffect, useRef, useState } from "react";
import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { glemMig } from "@/admin/session";
import { Besked, EngangsKode, KodeFelt, LoginRamme, useHandling } from "@/admin/ui";
import { gemAdgangskode, gendanStart } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/ny-adgangskode")({ head: () => ({ meta: [{ title: "Vælg ny adgangskode | Knud Pedersen" }] }), component: Ny });
function Ny() {
  const router = useRouter();
  const [trin, setTrin] = useState({ venter: true });
  const [password, setPassword] = useState("");
  const [kode, setKode] = useState("");
  const h = useHandling();
  const startet = useRef(false);
  useEffect(() => {
    if (startet.current) return;
    startet.current = true;
    const p = new URLSearchParams(window.location.hash.slice(1) || window.location.search.slice(1));
    window.history.replaceState(null, "", "/admin/ny-adgangskode"); // nøglen må ikke blive stående i adressen
    const d = Object.fromEntries(["access_token", "refresh_token", "token_hash"].map((k) => [k, p.get(k)]).filter((x) => x[1]));
    if (!d.access_token && !d.token_hash) { setTrin({ fejl: "Linket er udløbet eller allerede brugt. Bed om et nyt." }); return; }
    gendanStart({ data: d }).then((r) => setTrin(r.ok ? { klar: true, kode: r.kode } : { fejl: r.fejl })).catch(() => setTrin({ fejl: "Der er ikke forbindelse til serveren. Åbn linket fra mailen igen." }));
  }, []);
  return (
    <LoginRamme titel="Vælg ny adgangskode" venter={trin.venter || h.venter} tekst={trin.venter ? "Åbner linket …" : "Gemmer …"}>
      {trin.fejl && <><Besked status={{ fejl: trin.fejl }} /><Link to="/admin/glemt-adgangskode" className="a-knap a-knap--bred">Få et nyt link</Link></>}
      {trin.klar && (
        <form onSubmit={(e) => { e.preventDefault(); h.koer(() => gemAdgangskode({ data: { password, kode } }), { efter: async (r) => { glemMig(); await router.navigate({ to: r.videre }); } }); }}>
          <KodeFelt label="Ny adgangskode" autoComplete="new-password" minLength={12} required hjaelp="Mindst 12 tegn. Tre eller fire tilfældige ord er nemme at huske." value={password} onChange={(e) => setPassword(e.target.value)} />
          {trin.kode && <EngangsKode required value={kode} onChange={(e) => setKode(e.target.value)} />}
          <Besked status={h.status} />
          <button type="submit" className="a-knap a-knap--bred" disabled={h.venter}>Gem adgangskoden</button>
        </form>
      )}
    </LoginRamme>
  );
}
