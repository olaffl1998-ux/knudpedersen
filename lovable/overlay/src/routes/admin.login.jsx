import { useState } from "react";
import { Link, createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { glemMig, hvemErJeg } from "@/admin/session";
import { Besked, Felt, KodeFelt, LoginRamme, useHandling } from "@/admin/ui";
import { logInd } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/login")({
  validateSearch: (s) => (s.grund === "inaktiv" ? { grund: "inaktiv" } : {}),
  beforeLoad: async () => { if ((await hvemErJeg().catch(() => ({}))).adgang) throw redirect({ to: "/admin" }); },
  head: () => ({ meta: [{ title: "Log ind | Knud Pedersen" }] }),
  component: LogInd,
});
function LogInd() {
  const { grund } = Route.useSearch();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const h = useHandling();
  return (
    <LoginRamme titel="Log ind" venter={h.venter}>
      {grund && !h.status && <p className="a-besked">Du blev logget ud, fordi der ikke havde været aktivitet i 30 minutter.</p>}
      <form method="post" onSubmit={(e) => { e.preventDefault(); h.koer(() => logInd({ data: { email, password } }), { efter: async (r) => { glemMig(); await router.navigate({ to: r.videre }); } }); }}>
        <Felt label="E-mail" type="email" autoComplete="username" autoCapitalize="none" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <KodeFelt autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <Besked status={h.status} />
        <button type="submit" className="a-knap a-knap--bred" disabled={h.venter}>Log ind</button>
      </form>
      <Link to="/admin/glemt-adgangskode" className="a-link">Glemt adgangskode?</Link>
    </LoginRamme>
  );
}
