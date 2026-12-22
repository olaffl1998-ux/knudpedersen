import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { DatoInput, TidInput } from "@/admin/felter";
import LogoLoader from "@/components/LogoLoader";
import { announce } from "@/lib/announce";
import { bekraeftIgen } from "@/lib/admin-fns";
import { LOGO } from "@/lib/site";

export function Skjold({ h = 44, on }) {
  return <img src={on === "dark" ? LOGO.light : LOGO.dark} width={Math.round((h * 139) / 184)} height={h} alt="Knud Pedersen" className="a-skjold" />;
}

/** Vindue oven på siden. Browserens eget <dialog> holder tastaturet inde i vinduet og lukker med Esc */
export function Vindue({ titel, onLuk, children }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} className="a-vindue" aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onLuk?.(); }}>
      <h2 id={id}>{titel}</h2>
      {children}
    </dialog>
  );
}

export function Felt({ label, hjaelp, fejl, children, ...p }) {
  const id = useId();
  const Tag = p.som || { date: DatoInput, time: TidInput }[p.type] || "input";
  const { som, ...rest } = p;
  return (
    <div className={`a-felt${fejl ? " a-felt--fejl" : ""}`}>
      <label htmlFor={id}>{label}</label>
      <Tag id={id} aria-invalid={fejl ? true : undefined} aria-describedby={hjaelp || fejl ? `${id}-h` : undefined} {...rest}>{children}</Tag>
      {(fejl || hjaelp) && <small id={`${id}-h`}>{fejl || hjaelp}</small>}
    </div>
  );
}
/** Adgangskode med "Vis", så man kan kontrollere, hvad man har tastet */
export function KodeFelt({ label = "Adgangskode", ...p }) {
  const [vis, setVis] = useState(false);
  return (
    <div className="a-kode">
      <Felt label={label} type={vis ? "text" : "password"} autoCapitalize="none" spellCheck={false} {...p} />
      <button type="button" className="a-link" aria-pressed={vis} onClick={() => setVis(!vis)}>{vis ? "Skjul" : "Vis"}</button>
    </div>
  );
}
/** Seks cifre fra telefonen. Mobilen foreslår selv taltastatur og kode */
export const EngangsKode = ({ label = "Kode fra appen", ...p }) => <Felt label={label} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]*" maxLength={7} className="a-cifre" {...p} />;

export function Besked({ status }) {
  if (!status) return null;
  return <p className={`a-besked a-besked--${status.fejl ? "fejl" : "ok"}`} role={status.fejl ? "alert" : "status"}>{status.fejl || status.ok}{status.logind && <> <a href="/admin/login" target="_blank" rel="noreferrer">Log ind i et nyt vindue</a>, og prøv så igen her. Det, du har skrevet, bliver stående.</>}</p>;
}

/* ---- Ny loginbekræftelse før rolleændringer, eksport og sletning ---- */
const Bekraeft = createContext(async () => false);
export function BekraeftLogin({ mig, children }) {
  const [aaben, setAaben] = useState(null);
  const spoerg = useCallback(() => new Promise((svar) => setAaben({ svar })), []);
  const luk = (v) => { aaben?.svar(v); setAaben(null); };
  return (
    <Bekraeft.Provider value={spoerg}>
      {children}
      {aaben && <BekraeftVindue tofaktor={mig.harTofaktor} onSvar={luk} />}
    </Bekraeft.Provider>
  );
}
function BekraeftVindue({ tofaktor, onSvar }) {
  const [password, setPassword] = useState("");
  const [kode, setKode] = useState("");
  const h = useHandling();
  return (
    <Vindue titel="Bekræft, at det er dig" onLuk={() => onSvar(false)}>
      <form onSubmit={(e) => { e.preventDefault(); h.koer(() => bekraeftIgen({ data: { password, kode } }), { efter: () => onSvar(true) }); }}>
        <p>Handlingen ændrer adgang eller vedrører kundeoplysninger. Skriv derfor din adgangskode igen{tofaktor ? " og en ny kode fra telefonen" : ""}.</p>
        <KodeFelt autoComplete="current-password" required autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
        {tofaktor && <EngangsKode required value={kode} onChange={(e) => setKode(e.target.value)} />}
        <Besked status={h.status} />
        <div className="a-knapper"><GemKnap venter={h.venter} tekst="Bekræfter …">Bekræft</GemKnap><button type="button" className="a-knap a-knap--let" onClick={() => onSvar(false)}>Fortryd</button></div>
      </form>
    </Vindue>
  );
}

/**
 * Fælles måde at gemme på: låser knappen, så intet gemmes to gange, viser fejl med mulighed for at prøve igen,
 * og beder om ny loginbekræftelse, når serveren kræver det. Det, brugeren har skrevet, bliver altid stående.
 */
export function useHandling() {
  const spoerg = useContext(Bekraeft);
  const [venter, setVenter] = useState(false);
  const [status, setStatus] = useState(null);
  const laas = useRef(false);
  const koer = useCallback(async (fn, { ok, efter } = {}) => {
    if (laas.current) return;
    laas.current = true;
    setVenter(true);
    setStatus(null);
    try {
      let r = await fn();
      if (r?.bekraeft) {
        setVenter(false);
        if (!(await spoerg())) { setStatus({ fejl: "Handlingen er ikke gennemført, fordi loginet ikke blev bekræftet." }); return; }
        setVenter(true);
        r = await fn();
      }
      if (r && r.ok === false) { setStatus({ fejl: r.fejl || "Noget gik galt. Prøv igen.", logind: r.logind }); return r; }
      await efter?.(r);
      if (ok) { setStatus({ ok }); announce(ok); }
      return r;
    } catch {
      setStatus({ fejl: "Der er ikke forbindelse til serveren. Intet er gået tabt. Prøv igen." });
    } finally {
      laas.current = false;
      setVenter(false);
    }
  }, [spoerg]);
  return { koer, venter, status, setStatus };
}
/** Gem-knap med det lille logo ved siden af, når det varer over 300 ms */
export function GemKnap({ venter, tekst = "Gemmer …", children, fremdrift, className = "a-knap", ...p }) {
  return (
    <span className="a-gem">
      <button type="submit" className={className} disabled={venter} {...p}>{children}</button>
      {venter && <LogoLoader size="s" text={tekst} progress={fremdrift} />}
    </span>
  );
}

export const Ingen = ({ tekst = "Du har ikke adgang til denne side." }) => (
  <div className="a-kort a-tom"><h1>Ingen adgang</h1><p>{tekst} Tal med en, der har fuld adgang, hvis du mangler den.</p><Link to="/admin" className="a-knap a-knap--let">Til forsiden</Link></div>
);
const Venter = () => <div className="a-venter"><LogoLoader size="m" text="Henter siden …" delay={0} /></div>;
const SideFejl = ({ reset, error }) => (
  <div className="a-kort a-tom" role="alert"><h1>Siden kunne ikke hentes</h1><p>{/Noget gik|Der er ikke/.test(error?.message || "") ? error.message : "Der er måske ikke forbindelse lige nu."}</p><button type="button" className="a-knap" onClick={() => (reset ? reset() : window.location.reload())}>Prøv igen</button></div>
);
/** Fælles for alle sider i admin: det lille logo vises i indholdet efter 300 ms, mens menuen bliver stående */
export const side = { preloadStaleTime: 5000, pendingComponent: Venter, pendingMs: 300, pendingMinMs: 0, errorComponent: SideFejl };
/** Loadere kaster ved fejl, så "Prøv igen" vises */
export const data = (r) => { if (r?.ok) return r.data; if (r?.logind) { if (typeof window !== "undefined") window.location.assign("/admin/login"); return null; } throw new Error(r?.fejl || "Noget gik galt."); };

/** Rammen om login, tofaktorkode og invitation. Under ventetid står det store logo i midten */
export function LoginRamme({ titel, venter, tekst = "Logger ind …", children }) {
  return (
    <div className="a-login">
      <div className="a-login__kort" aria-busy={venter || undefined}>
        <Skjold h={76} />
        <h1>{titel}</h1>
        {children}
        {venter && <div className="a-login__venter"><LogoLoader size="l" text={tekst} /></div>}
      </div>
    </div>
  );
}
export async function kopier(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { return false; }
}
