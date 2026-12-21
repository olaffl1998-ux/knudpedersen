import { useState } from "react";
import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import Telefon from "@/admin/Telefon";
import { glemMig } from "@/admin/session";
import { Besked, EngangsKode, LoginRamme, useHandling } from "@/admin/ui";
import { bekraeftKode, logUd, toTrinStatus } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/to-trin")({
  loader: async () => { const r = await toTrinStatus(); if (r.trin === "login") throw redirect({ to: "/admin/login" }); if (r.trin === "faerdig") throw redirect({ to: "/admin" }); return r; },
  staleTime: 0,
  head: () => ({ meta: [{ title: "Bekræft med telefonen | Knud Pedersen" }] }),
  component: ToTrin,
});
function ToTrin() {
  const { trin } = Route.useLoaderData();
  const router = useRouter();
  const [kode, setKode] = useState("");
  const h = useHandling();
  const videre = async () => { glemMig(); await router.navigate({ to: "/admin" }); };
  const fortryd = <button type="button" className="a-link" onClick={async () => { await logUd(); glemMig(); router.navigate({ to: "/admin/login" }); }}>Log ind som en anden</button>;
  if (trin === "opsaet") return (
    <LoginRamme titel="Sæt tofaktorlogin op">
      <p>Din rolle har fuld adgang. Derfor skal du også bekræfte med din telefon, hver gang du logger ind.</p>
      <Telefon onFaerdig={videre} />
      {fortryd}
    </LoginRamme>
  );
  return (
    <LoginRamme titel="Bekræft med telefonen" venter={h.venter}>
      <p>Åbn din kode-app, og skriv de seks cifre ud for Knud Pedersen.</p>
      <form onSubmit={(e) => { e.preventDefault(); h.koer(() => bekraeftKode({ data: { kode } }), { efter: videre }); }}>
        <EngangsKode required autoFocus value={kode} onChange={(e) => setKode(e.target.value)} />
        <Besked status={h.status} />
        <button type="submit" className="a-knap a-knap--bred" disabled={h.venter}>Bekræft</button>
      </form>
      <p className="a-graa">Har du mistet telefonen? Bed en anden med fuld adgang om at nulstille dit tofaktorlogin.</p>
      {fortryd}
    </LoginRamme>
  );
}
