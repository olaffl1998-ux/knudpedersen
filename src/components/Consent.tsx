"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useEn } from "@/lib/useEn";

/**
 * Cookie-samtykke. Intet statistik-, marketing- eller tredjepartsindhold (kort, video)
 * indlæses, før brugeren har givet samtykke til den kategori.
 * Før lancering kan dette erstattes af en certificeret CMP (fx Cookiebot) med Google Consent Mode v2.
 */

export type Consent = { statistics: boolean; marketing: boolean; external: boolean };
type Ctx = { consent: Consent | null; save: (c: Consent) => void; open: () => void };

const KEY = "kp-consent-v1";
const ConsentCtx = createContext<Ctx>({ consent: null, save: () => {}, open: () => {} });
export const useConsent = () => useContext(ConsentCtx);

export function ConsentProvider({ children }: { children: ReactNode }) {
  const [consent, setConsent] = useState<Consent | null>(null);
  const [show, setShow] = useState(false);
  const [custom, setCustom] = useState(false);
  const [draft, setDraft] = useState<Consent>({ statistics: false, marketing: false, external: false });
  const en = useEn();
  const T = (da: string, e: string) => (en ? e : da);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) { setConsent(JSON.parse(raw)); return; }
    } catch {}
    setShow(true);
  }, []);

  const save = (c: Consent) => {
    setConsent(c);
    setShow(false);
    setCustom(false);
    try { localStorage.setItem(KEY, JSON.stringify({ ...c, date: new Date().toISOString() })); } catch {}
  };

  return (
    <ConsentCtx.Provider value={{ consent, save, open: () => { setDraft(consent ?? draft); setShow(true); } }}>
      {children}
      {show && (
        <div className="cookie" role="dialog" aria-label={T("Cookie-indstillinger", "Cookie settings")}>
          <div>
            <h2>Cookies</h2>
            <p>
              {T("Nødvendige cookies får siden til at virke. Med dit samtykke bruger vi også cookies til statistik og marketing, og vi viser indhold fra Google Maps. Du kan altid ændre dit valg nederst på siden.",
                "Necessary cookies make the site work. With your consent we also use cookies for statistics and marketing, and we show content from Google Maps. You can change your choice at any time at the bottom of the page.")}{" "}
              <Link href="/cookiepolitik" hrefLang="da">{T("Læs cookiepolitikken", "Read the cookie policy (in Danish)")}</Link>.
            </p>
            {custom && (
              <fieldset>
                <legend className="note">{T("Vælg kategorier", "Choose categories")}</legend>
                <label className="check"><input type="checkbox" checked disabled /> <span>{T("Nødvendige (altid aktive)", "Necessary (always on)")}</span></label>
                <label className="check"><input id="c-stat" type="checkbox" checked={draft.statistics} onChange={(e) => setDraft({ ...draft, statistics: e.target.checked })} /> {T("Statistik", "Statistics")}</label>
                <label className="check"><input id="c-mark" type="checkbox" checked={draft.marketing} onChange={(e) => setDraft({ ...draft, marketing: e.target.checked })} /> {T("Marketing", "Marketing")}</label>
                <label className="check"><input id="c-ext" type="checkbox" checked={draft.external} onChange={(e) => setDraft({ ...draft, external: e.target.checked })} /> {T("Eksternt indhold (kort)", "External content (map)")}</label>
              </fieldset>
            )}
            {/* "Afvis alle" og "Accepter alle" er lige synlige og lige lette at vælge */}
            <div className="btn-row">
              <button className="btn" type="button" onClick={() => save({ statistics: false, marketing: false, external: false })}>{T("Afvis alle", "Reject all")}</button>
              <button className="btn" type="button" onClick={() => save({ statistics: true, marketing: true, external: true })}>{T("Accepter alle", "Accept all")}</button>
            </div>
            <p style={{ marginTop: 16, marginBottom: 0 }}>
              {custom ? (
                <button className="linklike" type="button" onClick={() => save(draft)}>{T("Gem mine valg", "Save my choices")}</button>
              ) : (
                <button className="linklike" type="button" onClick={() => setCustom(true)}>{T("Tilpas valg", "Customise")}</button>
              )}
            </p>
          </div>
        </div>
      )}
    </ConsentCtx.Provider>
  );
}

export function CookieSettingsButton() {
  const { open } = useConsent();
  const en = useEn();
  return <button type="button" className="linklike" onClick={open}>{en ? "Cookie settings" : "Cookie-indstillinger"}</button>;
}

/** Viser Google Maps kun efter samtykke til eksternt indhold */
export function MapEmbed({ query, label }: { query: string; label: string }) {
  const { consent, save } = useConsent();
  const en = useEn();
  if (consent?.external) {
    return (
      <iframe
        title={label}
        src={`https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`}
        style={{ border: 0, width: "100%", aspectRatio: "16/10" }}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    );
  }
  return (
    <div className="map" role="group" aria-label={label}>
      <b>Skt. Clemens Torv 6, Aarhus</b>
      <button type="button" className="btn btn--outline" onClick={() => save({ ...(consent ?? { statistics: false, marketing: false }), external: true })}>
        {en ? "Show map (Google Maps sets cookies)" : "Vis kort (Google Maps sætter cookies)"}
      </button>
    </div>
  );
}

/** Statistik- og marketingscripts. Listerne er tomme i dag (siden bruger ingen sporing); scripts, der tilføjes her,
    indlæses først, når besøgende har givet samtykke til den pågældende kategori. */
export const CONSENT_SCRIPTS: { statistics: string[]; marketing: string[] } = { statistics: [], marketing: [] };

export function ConsentScripts() {
  const { consent } = useConsent();
  useEffect(() => {
    if (!consent) return;
    for (const cat of ["statistics", "marketing"] as const) {
      if (!consent[cat]) continue;
      for (const src of CONSENT_SCRIPTS[cat]) {
        if (document.querySelector(`script[data-consent-src="${src}"]`)) continue;
        const s = document.createElement("script");
        s.src = src; s.async = true; s.dataset.consentSrc = src;
        document.head.appendChild(s);
      }
    }
  }, [consent]);
  return null;
}
