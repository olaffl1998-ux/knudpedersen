"use client";

import Link from "next/link";
import { useState } from "react";
import { useEn } from "@/lib/useEn";

/** Tilmelding til nyhedsbrev. Samtykkefeltet er aldrig forudafkrydset (GDPR). */
export default function Newsletter({ dark = false, id = "nyhedsbrev" }: { dark?: boolean; id?: string }) {
  const [email, setEmail] = useState("");
  const [ok, setOk] = useState(false);
  const [consent, setConsent] = useState(false);
  const [err, setErr] = useState<{ email?: string; consent?: string }>({});
  const [state, setState] = useState<"idle" | "sending" | "done" | "failed">("idle");
  const en = useEn();
  const T = (da: string, e: string) => (en ? e : da);

  if (state === "done") return <p role="status">{T("Tak, du er nu tilmeldt nyhedsbrevet. Du kan altid afmelde dig igen.", "Thank you, you are now subscribed to the newsletter. You can unsubscribe at any time.")}</p>;

  return (
    <form noValidate onSubmit={async (e) => {
      e.preventDefault();
      const er: typeof err = {};
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) er.email = T("Skriv en gyldig e-mailadresse.", "Enter a valid email address.");
      if (!consent) er.consent = T("Sæt flueben for at give samtykke.", "Tick the box to give your consent.");
      setErr(er);
      if (Object.keys(er).length) return;
      setState("sending");
      try {
        const r = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, consent }) });
        setState(r.ok ? "done" : "failed");
      } catch { setState("failed"); }
      setOk(true);
    }}>
      <div className="field">
        <label htmlFor={`${id}-email`}>{T("E-mailadresse", "Email address")}</label>
        <div className="row">
          <input id={`${id}-email`} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!err.email || undefined} aria-describedby={err.email ? `${id}-email-err` : undefined} />
          <button className={dark ? "btn btn--light" : "btn"} type="submit" disabled={state === "sending"}>{T("Tilmeld", "Subscribe")}</button>
        </div>
        {err.email && <p className="error" id={`${id}-email-err`}>{err.email}</p>}
      </div>
      <div className="check">
        <input id={`${id}-consent`} type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} aria-describedby={err.consent ? `${id}-consent-err` : undefined} />
        <label htmlFor={`${id}-consent`}>{T("Ja tak, Knud Pedersen må sende mig nyheder om ure, smykker og arrangementer på e-mail. Jeg kan altid afmelde mig. Læs ", "Yes please, Knud Pedersen may send me news about watches, jewellery and events by email. I can unsubscribe at any time. Read the ")}<Link href="/privatlivspolitik" hrefLang={en ? "da" : undefined}>{T("privatlivspolitikken", "privacy policy (in Danish)")}</Link>.</label>
        {err.consent && <p className="error" id={`${id}-consent-err`}>{err.consent}</p>}
      </div>
      {ok && state === "failed" && <p className="error" role="alert">{T("Tilmeldingen gik ikke igennem. Prøv igen senere.", "The subscription did not go through. Please try again later.")}</p>}
    </form>
  );
}
