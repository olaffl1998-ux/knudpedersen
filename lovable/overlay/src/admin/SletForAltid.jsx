import { adminKald } from "@/lib/admin-fns";

/** Permanent sletning af en booking eller henvendelse. Kun for roller med rettigheden, og databasen kræver, at loginet er bekræftet igen */
export const SletForAltid = ({ id, h, efter, onFortryd }) => (
  <div className="a-advarsel" role="alert"><p>Oplysningerne slettes for altid og kan ikke hentes tilbage.</p><div className="a-knapper"><button type="button" className="a-knap a-knap--fare" disabled={h.venter} onClick={() => h.koer(() => adminKald({ data: { fn: "adm_henvendelse_slet", args: { p_id: id } } }), { ok: "Slettet.", efter })}>Slet for altid</button><button type="button" className="a-knap a-knap--let" onClick={onFortryd}>Behold</button></div></div>
);
