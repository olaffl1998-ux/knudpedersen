"use client";

import Link from "next/link";
import { useState } from "react";
import { sendInquiry } from "@/lib/send";

const BUDGETS = {
  da: ["Under 25.000 kr.", "25.000–50.000 kr.", "50.000–100.000 kr.", "100.000–200.000 kr.", "Over 200.000 kr.", "Ved ikke endnu"],
  en: ["Under DKK 25,000", "DKK 25,000–50,000", "DKK 50,000–100,000", "DKK 100,000–200,000", "Over DKK 200,000", "Not sure yet"],
};

/** Forespørgsel på et brugt ur: ønsket mærke, model, budget og kontaktoplysninger */
export default function UsedWatchForm({ brands, en = false }: { brands: string[]; en?: boolean }) {
  const T = en
    ? { brand: "Preferred brand", any: "Any brand", model: "Model or reference (optional)", budget: "Budget", choose: "Choose", name: "Name", email: "Email", phone: "Phone (optional)", msg: "Anything else? (optional)", consent: "Knud Pedersen may use my details to answer my enquiry. See the", policy: "privacy policy", send: "Send enquiry", sending: "Sending…", failed: "Your enquiry could not be sent. Please try again or call us.", okH: "Thank you for your enquiry", ok: "We will get back to you as soon as possible, usually within one working day.", eName: "Please enter your name.", eEmail: "Please enter a valid email address, e.g. name@mail.com.", eBudget: "Please choose a budget.", eConsent: "Please tick the box so we may use your details to reply." }
    : { brand: "Ønsket mærke", any: "Alle mærker", model: "Model eller reference (valgfrit)", budget: "Budget", choose: "Vælg", name: "Navn", email: "E-mail", phone: "Telefon (valgfrit)", msg: "Andet, vi skal vide? (valgfrit)", consent: "Knud Pedersen må bruge mine oplysninger til at svare på min henvendelse. Se", policy: "privatlivspolitikken", send: "Send forespørgsel", sending: "Sender…", failed: "Forespørgslen kunne ikke sendes. Prøv igen, eller ring til os.", okH: "Tak for din forespørgsel", ok: "Vi vender tilbage hurtigst muligt, normalt inden for en hverdag.", eName: "Skriv dit navn.", eEmail: "Skriv en gyldig e-mailadresse, fx navn@mail.dk.", eBudget: "Vælg et budget.", eConsent: "Sæt flueben, så vi må bruge dine oplysninger til at svare dig." };
  const [v, setV] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [state, setState] = useState<"idle" | "sending" | "done" | "failed">("idle");
  const errors: Record<string, string> = {};
  if (!v.name?.trim()) errors.name = T.eName;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email || "")) errors.email = T.eEmail;
  if (!v.budget) errors.budget = T.eBudget;
  if (v.consent !== "1") errors.consent = T.eConsent;
  const show = (k: string) => touched[k] && errors[k];
  const a = (k: string) => ({ id: `u-${k}`, name: k, value: v[k] || "", onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value }), onBlur: () => setTouched({ ...touched, [k]: true }), "aria-invalid": !!show(k) || undefined, "aria-describedby": show(k) ? `u-${k}-err` : undefined });

  if (state === "done") return <div className="ok-box" role="status" tabIndex={-1}><h2>{T.okH}</h2><p>{T.ok}</p></div>;

  return (
    <form className="form" noValidate onSubmit={async (e) => {
      e.preventDefault();
      setTouched({ name: true, email: true, budget: true, consent: true });
      if (Object.keys(errors).length) { (e.currentTarget.querySelector("[aria-invalid=true]") as HTMLElement | null)?.focus(); return; }
      setState("sending");
      const ok = await sendInquiry({ mode: "message", purpose: en ? "Pre-owned watch" : "Brugte ure", brand: v.brand || "", subject: v.model || "", budget: v.budget, name: v.name, email: v.email, phone: v.phone || "", message: [v.model ? `Model: ${v.model}` : "", `Budget: ${v.budget}`, v.message || ""].filter(Boolean).join("\n") });
      setState(ok ? "done" : "failed");
    }}>
      <div className="form-2">
        <div className="field"><label htmlFor="u-brand">{T.brand}</label><select {...a("brand")}><option value="">{T.any}</option>{brands.map((b) => <option key={b}>{b}</option>)}</select></div>
        <div className="field"><label htmlFor="u-model">{T.model}</label><input {...a("model")} /></div>
      </div>
      <div className={`field${show("budget") ? " has-error" : ""}`}><label htmlFor="u-budget">{T.budget}</label><select {...a("budget")}><option value="">{T.choose}</option>{BUDGETS[en ? "en" : "da"].map((b) => <option key={b}>{b}</option>)}</select>{show("budget") && <p className="error" id="u-budget-err">{errors.budget}</p>}</div>
      <div className="form-2">
        <div className={`field${show("name") ? " has-error" : ""}`}><label htmlFor="u-name">{T.name}</label><input {...a("name")} autoComplete="name" />{show("name") && <p className="error" id="u-name-err">{errors.name}</p>}</div>
        <div className={`field${show("email") ? " has-error" : ""}`}><label htmlFor="u-email">{T.email}</label><input {...a("email")} type="email" autoComplete="email" />{show("email") && <p className="error" id="u-email-err">{errors.email}</p>}</div>
      </div>
      <div className="field"><label htmlFor="u-phone">{T.phone}</label><input {...a("phone")} type="tel" autoComplete="tel" /></div>
      <div className="field"><label htmlFor="u-message">{T.msg}</label><textarea {...a("message")} /></div>
      <div className="check">
        <input id="u-consent" type="checkbox" checked={v.consent === "1"} aria-invalid={!!show("consent") || undefined} onChange={(e) => { setV({ ...v, consent: e.target.checked ? "1" : "" }); setTouched({ ...touched, consent: true }); }} />
        <label htmlFor="u-consent">{T.consent} <Link href="/privatlivspolitik">{T.policy}</Link>.</label>
        {show("consent") && <p className="error">{errors.consent}</p>}
      </div>
      <div className="btn-row"><button className="btn" type="submit" disabled={state === "sending"}>{state === "sending" ? T.sending : T.send}</button></div>
      {state === "failed" && <p className="error" role="alert">{T.failed}</p>}
    </form>
  );
}
