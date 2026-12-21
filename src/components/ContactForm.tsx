"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useEn } from "@/lib/useEn";

const TOPICS = [
  { da: "Ure", en: "Watches" }, { da: "Smykker", en: "Jewellery" }, { da: "Service og reparation", en: "Service and repair" }, { da: "Andet", en: "Something else" },
];

/**
 * Kontaktformular med validering i feltet (vises når feltet forlades og ved afsendelse).
 * "Spørg, om uret er i butikken" på produktsiden udfylder formularen via adressen: ?emne=<model og reference>&formaal=lager
 */
export default function ContactForm() {
  const en = useEn();
  const T = (da: string, e: string) => (en ? e : da);
  const [v, setV] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [state, setState] = useState<"idle" | "sending" | "done" | "failed">("idle");
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const subject = q.get("emne")?.slice(0, 160);
    if (!subject) return;
    setV((o) => ({
      ...o, subject, purpose: q.get("formaal") === "smykker" ? T("Smykker", "Jewellery") : T("Ure", "Watches"),
      message: q.get("formaal") === "lager" || q.get("formaal") === "smykker"
        ? T(`Hej. Jeg vil gerne høre, om ${subject} er i butikken, så jeg kan se det.`, `Hello. I would like to know if the ${subject} is in the store, so I can see it.`)
        : o.message ?? "",
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const errors: Record<string, string> = {};
  if (!v.name?.trim()) errors.name = T("Skriv dit navn.", "Enter your name.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email || "")) errors.email = T("Skriv en gyldig e-mailadresse, fx navn@mail.dk.", "Enter a valid email address, e.g. name@mail.com.");
  if (!v.message?.trim() || v.message.trim().length < 5) errors.message = T("Skriv din besked.", "Write your message.");
  if (v.consent !== "1") errors.consent = T("Sæt flueben, så vi må bruge dine oplysninger til at svare dig.", "Tick the box so we may use your details to reply.");
  const show = (k: string) => touched[k] && errors[k];
  const a = (k: string) => ({ id: `c-${k}`, value: v[k] || "", onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value }), onBlur: () => setTouched({ ...touched, [k]: true }), "aria-invalid": !!show(k) || undefined, "aria-describedby": show(k) ? `c-${k}-err` : undefined });

  if (state === "done") return <div className="ok-box" role="status"><h2>{T("Tak for din besked", "Thank you for your message")}</h2><p>{T("Vi svarer hurtigst muligt, normalt inden for en hverdag.", "We will reply as soon as possible, usually within one working day.")}</p></div>;

  return (
    <form className="form" noValidate onSubmit={async (e) => {
      e.preventDefault();
      setTouched({ name: true, email: true, message: true, consent: true });
      const first = Object.keys(errors)[0];
      if (first) { document.getElementById(`c-${first}`)?.focus(); return; }
      setState("sending");
      try {
        const r = await fetch("/api/booking", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...v, mode: "message", consent: true }) });
        setState(r.ok ? "done" : "failed");
      } catch { setState("failed"); }
    }}>
      <div className="field">
        <label htmlFor="c-purpose">{T("Emne", "Topic")}</label>
        <select {...a("purpose")}><option value="">{T("Vælg emne", "Choose a topic")}</option>{TOPICS.map((t) => <option key={t.da}>{en ? t.en : t.da}</option>)}</select>
      </div>
      {v.subject && <p className="notice">{T("Om", "About")}: <strong>{v.subject}</strong></p>}
      <div className="form-2">
        <div className={`field${show("name") ? " has-error" : ""}`}><label htmlFor="c-name">{T("Navn", "Name")}</label><input {...a("name")} autoComplete="name" />{show("name") && <p className="error" id="c-name-err">{errors.name}</p>}</div>
        <div className={`field${show("email") ? " has-error" : ""}`}><label htmlFor="c-email">{T("E-mail", "Email")}</label><input {...a("email")} type="email" autoComplete="email" />{show("email") && <p className="error" id="c-email-err">{errors.email}</p>}</div>
      </div>
      <div className="field"><label htmlFor="c-phone">{T("Telefon (valgfrit)", "Phone (optional)")}</label><input {...a("phone")} type="tel" autoComplete="tel" /></div>
      <div className={`field${show("message") ? " has-error" : ""}`}><label htmlFor="c-message">{T("Besked", "Message")}</label><textarea {...a("message")} />{show("message") && <p className="error" id="c-message-err">{errors.message}</p>}</div>
      <div className="check">
        <input id="c-consent" type="checkbox" aria-invalid={!!show("consent") || undefined} aria-describedby={show("consent") ? "c-consent-err" : undefined} checked={v.consent === "1"} onChange={(e) => { setV({ ...v, consent: e.target.checked ? "1" : "" }); setTouched({ ...touched, consent: true }); }} />
        <label htmlFor="c-consent">{T("Knud Pedersen må bruge mine oplysninger til at svare på min henvendelse. Se ", "Knud Pedersen may use my details to answer my enquiry. See the ")}<Link href="/privatlivspolitik" hrefLang={en ? "da" : undefined}>{T("privatlivspolitikken", "privacy policy (in Danish)")}</Link>.</label>
        {show("consent") && <p className="error" id="c-consent-err">{errors.consent}</p>}
      </div>
      <div className="btn-row"><button className="btn" type="submit" disabled={state === "sending"}>{state === "sending" ? T("Sender…", "Sending…") : T("Send besked", "Send message")}</button></div>
      {state === "failed" && <p className="error" role="alert">{T("Beskeden kunne ikke sendes. Prøv igen, eller ring til os.", "The message could not be sent. Please try again, or call us.")}</p>}
    </form>
  );
}
