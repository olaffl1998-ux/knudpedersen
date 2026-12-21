"use client";
import { postBooking } from "@/lib/forms-client";
import Link from "@/lib/next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { business } from "@/lib/site";
import { bookableDays, fmtTime, meetingSlots } from "@/data/hours";
import { useEn } from "@/lib/useEn";
import { MonthCalendar } from "./MonthCalendar";
const PURPOSES = [
    { key: "ur", da: "Se eller prøve et ur", en: "See or try on a watch" },
    { key: "smykker", da: "Smykker", en: "Jewellery" },
    { key: "vielsesringe", da: "Vielsesringe", en: "Wedding rings" },
    { key: "service", da: "Service eller reparation", en: "Service or repair" },
    { key: "andet", da: "Andet", en: "Something else" },
];
const STEPS = { da: ["Formål", "Mærke", "Dato og tid", "Dine oplysninger", "Bekræft"], en: ["Purpose", "Brand", "Date and time", "Your details", "Confirm"] };
const DRAFT = "kp-booking-draft-v1";
export const RECEIPT = "kp-booking-receipt-v1";
const UNSURE = { da: "Ved ikke endnu", en: "Not sure yet" };
export default function BookingFlow({ brands }) {
    const en = useEn();
    const T = (da, e) => (en ? e : da);
    const loc = en ? "en-GB" : "da-DK";
    const [step, setStepRaw] = useState(0);
    const [v, setV] = useState({});
    const [err, setErr] = useState({});
    const [state, setState] = useState("idle");
    const [ready, setReady] = useState(false);
    const head = useRef(null);
    const depth = useRef(0);
    const set = (k, x) => { setV((o) => ({ ...o, [k]: x })); setErr((e) => ({ ...e, [k]: "" })); };
    const needsBrand = v.purpose === "ur" || v.purpose === "service";
    /** Hvert trin får sin egen post i browserens historik, så tilbageknappen går et trin tilbage */
    const setStep = (n, push = true) => {
        setStepRaw(n);
        if (push) {
            window.history.pushState({ ...(window.history.state ?? {}), kpStep: n }, "");
            depth.current++;
        }
        requestAnimationFrame(() => head.current?.focus({ preventScroll: false }));
    };
    // Start: kladde fra tidligere besøg, så valg huskes, når man går tilbage. Et ur fra produktsiden (?emne=…&maerke=…) vælges på forhånd
    useEffect(() => {
        const q = new URLSearchParams(window.location.search);
        let init = {};
        let start = 0;
        try {
            const d = JSON.parse(sessionStorage.getItem(DRAFT) || "null");
            if (d?.v) {
                init = d.v;
                start = d.step ?? 0;
            }
        }
        catch { /* ingen kladde */ }
        const fromQuery = q.get("formaal") || q.get("maerke") || q.get("emne");
        if (fromQuery) {
            if (q.get("formaal") && PURPOSES.some((p) => p.key === q.get("formaal")))
                init.purpose = q.get("formaal");
            if (q.get("maerke")) {
                init.brand = brands.find((b) => b.slug === q.get("maerke"))?.name ?? "";
                init.purpose ||= "ur";
            }
            if (q.get("emne"))
                init.subject = q.get("emne").slice(0, 160);
            start = init.purpose && init.brand ? 2 : init.purpose ? 1 : 0;
        }
        // Datoer, der ikke længere kan bookes, fjernes fra kladden
        if (init.date && !bookableDays(6).some((x) => x.date === init.date)) {
            delete init.date;
            delete init.time;
            if (start > 2)
                start = 2;
        }
        setV(init);
        setStepRaw(start);
        window.history.replaceState({ ...(window.history.state ?? {}), kpStep: start }, "");
        setReady(true);
        const pop = (e) => { if (typeof e.state?.kpStep === "number") {
            setStepRaw(e.state.kpStep);
            depth.current = Math.max(0, depth.current - 1);
        } };
        window.addEventListener("popstate", pop);
        return () => window.removeEventListener("popstate", pop);
    }, [brands]);
    useEffect(() => {
        if (!ready)
            return;
        try {
            sessionStorage.setItem(DRAFT, JSON.stringify({ v: { ...v, consent: "" }, step: Math.min(step, 3) }));
        }
        catch { /* privat browsing */ }
    }, [v, step, ready]);
    const days = useMemo(() => bookableDays(3), []);
    const allowed = useMemo(() => new Set(days.map((d) => d.date)), [days]);
    const chosen = days.find((d) => d.date === v.date);
    const p = PURPOSES.find((x) => x.key === v.purpose);
    const purposeLabel = p ? (en ? p.en : p.da) : "";
    const dateLabel = (date) => { const [y, m, d] = date.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long" }); };
    const validate = (s = step) => {
        const e = {};
        if (s === 0 && !v.purpose)
            e.purpose = T("Vælg hvad mødet drejer sig om.", "Choose what the appointment is about.");
        if (s === 2) {
            if (!v.date)
                e.date = T("Vælg en dato i kalenderen.", "Choose a date in the calendar.");
            else if (!v.time)
                e.time = T("Vælg et tidspunkt.", "Choose a time.");
        }
        if (s === 3) {
            if (!v.name?.trim())
                e.name = T("Skriv dit navn.", "Enter your name.");
            if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email || ""))
                e.email = T("Skriv en gyldig e-mailadresse, fx navn@mail.dk.", "Enter a valid email address, e.g. name@mail.com.");
            if ((v.phone || "").replace(/\D/g, "").length < 8)
                e.phone = T("Skriv et telefonnummer med mindst 8 cifre.", "Enter a phone number with at least 8 digits.");
        }
        if (s === 4 && v.consent !== "1")
            e.consent = T("Sæt flueben, så vi må bruge dine oplysninger til at bekræfte mødet.", "Tick the box so we may use your details to confirm the appointment.");
        setErr(e);
        const first = Object.keys(e)[0];
        if (first)
            requestAnimationFrame(() => document.getElementById(first === "date" ? "cal-grid" : first === "time" ? "b-slots" : first === "purpose" ? "b-purpose" : `b-${first}`)?.focus());
        return !first;
    };
    const next = async () => {
        if (!validate())
            return;
        if (step === 0 && !needsBrand)
            return setStep(2);
        if (step < 4)
            return setStep(step + 1);
        setState("sending");
        try {
            const r = await postBooking({ ...v, purpose: purposeLabel, mode: "appointment", lang: en ? "en" : "da", consent: true });
            if (!r.ok) {
                setState("failed");
                return;
            }
            // Kvitteringen vises kun, når forespørgslen er modtaget og gemt
            const receipt = { purpose: purposeLabel, brand: v.brand, subject: v.subject, date: v.date, time: v.time, name: v.name, email: v.email, phone: v.phone, en };
            try {
                sessionStorage.setItem(RECEIPT, JSON.stringify(receipt));
                sessionStorage.removeItem(DRAFT);
            }
            catch { /* privat browsing */ }
            window.location.assign(en ? "/en/book/thank-you" : "/book-tid/tak");
        }
        catch {
            setState("failed");
        }
    };
    const back = () => {
        if (depth.current > 0)
            return window.history.back();
        const prev = step === 2 && !needsBrand ? 0 : step - 1;
        setStepRaw(prev);
        window.history.replaceState({ ...(window.history.state ?? {}), kpStep: prev }, "");
    };
    const fid = (k) => ({ id: `b-${k}`, "aria-invalid": !!err[k] || undefined, "aria-describedby": err[k] ? `b-${k}-err` : undefined });
    const E = ({ k }) => (err[k] ? <p className="error" id={`b-${k}-err`}>{err[k]}</p> : null);
    const errs = Object.entries(err).filter(([, x]) => x);
    const steps = STEPS[en ? "en" : "da"];
    return (<form className="form booking" noValidate onSubmit={(e) => { e.preventDefault(); next(); }}>
      <ol className="steps" aria-label={T("Trin", "Steps")}>
        {steps.map((s, i) => <li key={s} className={i < step ? "is-done" : i === step ? "is-current" : ""} aria-current={i === step ? "step" : undefined}>{i + 1}. {s}</li>)}
      </ol>
      <div ref={head} tabIndex={-1} className="booking__head" aria-live="polite">
        <span className="sr-only">{T(`Trin ${step + 1} af ${steps.length}: ${steps[step]}`, `Step ${step + 1} of ${steps.length}: ${steps[step]}`)}</span>
        {v.subject && <p className="notice">{T("Om", "About")}: <strong>{v.subject}</strong> <button type="button" className="linklike" onClick={() => set("subject", "")}>{T("Fjern", "Remove")}</button></p>}
      </div>
      {errs.length > 1 && (<div className="error-summary" role="alert">
          <p><strong>{T("Ret venligst følgende:", "Please correct the following:")}</strong></p>
          <ul>{errs.map(([k, x]) => <li key={k}><a href={`#b-${k}`}>{x}</a></li>)}</ul>
        </div>)}

      {step === 0 && (<fieldset>
          <legend className="h3 booking__legend">{T("Hvad drejer mødet sig om?", "What is the appointment about?")}</legend>
          <div className="choice-grid" id="b-purpose" tabIndex={-1} role="radiogroup" aria-describedby={err.purpose ? "b-purpose-err" : undefined}>
            {PURPOSES.map((x) => <label key={x.key} className="choice"><input type="radio" name="purpose" checked={v.purpose === x.key} onChange={() => set("purpose", x.key)}/>{en ? x.en : x.da}</label>)}
          </div>
          <E k="purpose"/>
          <p className="muted" style={{ marginTop: 16 }}>Rolex? {T("Book via", "Book via the")} <Link href="/rolex/contact-aarhus#book">{T("Rolex-sektionen", "Rolex section")}</Link>.</p>
        </fieldset>)}
      {step === 1 && (<fieldset>
          <legend className="h3 booking__legend">{T("Hvilket mærke? (valgfrit)", "Which brand? (optional)")}</legend>
          <div className="choice-grid">
            {brands.map((b) => <label key={b.slug} className="choice"><input type="radio" name="brand" checked={v.brand === b.name} onChange={() => set("brand", b.name)}/>{b.name}</label>)}
            <label className="choice"><input type="radio" name="brand" checked={v.brand === UNSURE.da || v.brand === UNSURE.en} onChange={() => set("brand", T(UNSURE.da, UNSURE.en))}/>{T(UNSURE.da, UNSURE.en)}</label>
          </div>
        </fieldset>)}
      {step === 2 && (<div className="booking__when">
          <div>
            <p className="h3 booking__legend" id="cal-label">{T("Vælg en dato", "Choose a date")}</p>
            <MonthCalendar allowed={allowed} value={v.date} onChange={(d) => { setV((o) => ({ ...o, date: d, time: o.date === d ? o.time : "" })); setErr({}); }} en={en} labelledBy="cal-label" invalid={!!err.date} describedBy={err.date ? "b-date-err" : undefined}/>
            <E k="date"/>
          </div>
          <div>
            {chosen ? (<fieldset>
                <legend className="h3 booking__legend">{T("Vælg et tidspunkt", "Choose a time")}</legend>
                <p className="muted" style={{ marginTop: 0 }}>{dateLabel(chosen.date)}. {T("Møderne varer en time.", "Appointments last one hour.")}</p>
                <div className="slots" id="b-slots" tabIndex={-1} role="group" aria-label={T("Ledige tider", "Available times")} aria-describedby={err.time ? "b-time-err" : undefined}>
                  {meetingSlots(chosen.y, chosen.m, chosen.d).map((t) => (<button key={t} type="button" className={`slot${v.time === t ? " is-on" : ""}`} aria-pressed={v.time === t} onClick={() => set("time", t)}>{T("kl. ", "")}{fmtTime(t, en)}</button>))}
                </div>
                <E k="time"/>
              </fieldset>) : <p className="muted booking__hint">{T("Vælg en dato i kalenderen for at se de ledige tider.", "Choose a date in the calendar to see the available times.")}</p>}
          </div>
        </div>)}
      {step === 3 && (<>
          <div className={`field${err.name ? " has-error" : ""}`}><label htmlFor="b-name">{T("Navn", "Name")}</label><input {...fid("name")} autoComplete="name" value={v.name || ""} onChange={(e) => set("name", e.target.value)}/><E k="name"/></div>
          <div className="form-2">
            <div className={`field${err.email ? " has-error" : ""}`}><label htmlFor="b-email">{T("E-mail", "Email")}</label><input {...fid("email")} type="email" autoComplete="email" value={v.email || ""} onChange={(e) => set("email", e.target.value)}/><E k="email"/></div>
            <div className={`field${err.phone ? " has-error" : ""}`}><label htmlFor="b-phone">{T("Telefon", "Phone")}</label><input {...fid("phone")} type="tel" autoComplete="tel" value={v.phone || ""} onChange={(e) => set("phone", e.target.value)}/><E k="phone"/></div>
          </div>
          <div className="field"><label htmlFor="b-message">{T("Besked (valgfrit)", "Message (optional)")}</label><textarea id="b-message" value={v.message || ""} onChange={(e) => set("message", e.target.value)}/></div>
        </>)}
      {step === 4 && (<>
          <h2 className="h3 booking__legend">{T("Tjek din forespørgsel", "Check your request")}</h2>
          <dl className="summary">
            <div><dt>{T("Formål", "Purpose")}</dt><dd>{purposeLabel} <button type="button" className="linklike" onClick={() => setStep(0)}>{T("Ret", "Edit")}</button></dd></div>
            {v.brand && <div><dt>{T("Mærke", "Brand")}</dt><dd>{v.brand} <button type="button" className="linklike" onClick={() => setStep(1)}>{T("Ret", "Edit")}</button></dd></div>}
            {v.subject && <div><dt>{T("Om", "About")}</dt><dd>{v.subject}</dd></div>}
            <div><dt>{T("Tid", "Time")}</dt><dd>{v.date && dateLabel(v.date)} {T("kl.", "at")} {v.time && fmtTime(v.time, en)} <button type="button" className="linklike" onClick={() => setStep(2)}>{T("Ret", "Edit")}</button></dd></div>
            <div><dt>{T("Kontakt", "Contact")}</dt><dd>{v.name}, {v.email}, {v.phone} <button type="button" className="linklike" onClick={() => setStep(3)}>{T("Ret", "Edit")}</button></dd></div>
            {v.message && <div><dt>{T("Besked", "Message")}</dt><dd>{v.message}</dd></div>}
          </dl>
          <div className="check">
            <input id="b-consent" type="checkbox" checked={v.consent === "1"} onChange={(e) => set("consent", e.target.checked ? "1" : "")} aria-invalid={!!err.consent || undefined} aria-describedby={err.consent ? "b-consent-err" : undefined}/>
            <label htmlFor="b-consent">{T("Knud Pedersen må bruge mine oplysninger til at bekræfte og forberede mødet. Se ", "Knud Pedersen may use my details to confirm and prepare the appointment. See the ")}<Link href="/privatlivspolitik" hrefLang="da">{T("privatlivspolitikken", "privacy policy (in Danish)")}</Link>.</label>
            <E k="consent"/>
          </div>
          <p className="muted">{T("Tiden er en forespørgsel. Vi bekræfter den på e-mail.", "The time is a request. We confirm it by email.")}</p>
        </>)}
      <div className="btn-row">
        {step > 0 && <button type="button" className="btn btn--outline" onClick={back}>{T("Tilbage", "Back")}</button>}
        <button type="submit" className="btn" disabled={state === "sending"}>{step < 4 ? T("Fortsæt", "Continue") : state === "sending" ? T("Sender…", "Sending…") : T("Send forespørgsel", "Send request")}</button>
      </div>
      {state === "failed" && <p className="error" role="alert">{T(`Forespørgslen blev ikke sendt. Dine valg er gemt. Prøv igen, eller ring på ${business.phone}.`, `The request was not sent. Your choices are saved. Try again, or call +45 ${business.phone}.`)}</p>}
    </form>);
}
/** Kvitteringssiden. Vises kun med en forespørgsel, der er sendt og gemt i denne browserfane */
export function BookingReceipt() {
    const en = useEn();
    const T = (da, e) => (en ? e : da);
    const [r, setR] = useState(undefined);
    useEffect(() => { try {
        setR(JSON.parse(sessionStorage.getItem(RECEIPT) || "null"));
    }
    catch {
        setR(null);
    } }, []);
    if (r === undefined)
        return null;
    if (!r)
        return (<div className="empty"><p>{T("Vi kan ikke finde en sendt forespørgsel i denne browser.", "We cannot find a sent request in this browser.")}</p><p className="btn-row" style={{ justifyContent: "center" }}><Link className="btn" href={en ? "/en/book" : "/book-tid"}>{T("Book en tid", "Book an appointment")}</Link></p></div>);
    const [y, m, d] = r.date.split("-").map(Number);
    const when = new Date(y, m - 1, d).toLocaleDateString(en ? "en-GB" : "da-DK", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const title = `${T("Møde hos Knud Pedersen", "Appointment at Knud Pedersen")}: ${r.purpose}${r.brand ? ` (${r.brand})` : ""}`;
    return (<div className="ok-box" role="status">
      <span className="label">{T("Tak", "Thank you")}, {r.name}</span>
      <h2>{T("Vi har modtaget din forespørgsel", "We have received your request")}</h2>
      <dl className="summary">
        <div><dt>{T("Formål", "Purpose")}</dt><dd>{r.purpose}{r.brand ? `, ${r.brand}` : ""}</dd></div>
        {r.subject && <div><dt>{T("Om", "About")}</dt><dd>{r.subject}</dd></div>}
        <div><dt>{T("Ønsket tid", "Requested time")}</dt><dd>{when} {T("kl.", "at")} {fmtTime(r.time, en)}</dd></div>
        <div><dt>{T("Sted", "Place")}</dt><dd>{business.name}, {business.street}, {business.postalCode} {business.city}</dd></div>
      </dl>
      <p>{T(`Vi bekræfter tiden på e-mail til ${r.email}. Har du spørgsmål, så ring på ${business.phone}.`, `We will confirm the time by email to ${r.email}. If you have questions, call +45 ${business.phone}.`)}</p>
      <div className="btn-row">
        <a className="btn" href={icsHref(r, title, en)} download="knud-pedersen.ics">{T("Føj til kalender", "Add to calendar")}</a>
        <Link className="btn btn--outline" href={en ? "/en" : "/"}>{T("Til forsiden", "Back to the home page")}</Link>
      </div>
    </div>);
}
function icsHref(r, title, en) {
    const [y, m, d] = r.date.split("-").map(Number);
    const h = parseInt(r.time);
    const p = (n) => String(n).padStart(2, "0");
    const dt = (hh) => `${y}${p(m)}${p(d)}T${p(hh)}${r.time.slice(3, 5)}00`;
    const body = [
        "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Knud Pedersen//Booking//DA", "BEGIN:VEVENT",
        `UID:${Date.now()}@knudpedersen.dk`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
        `DTSTART;TZID=Europe/Copenhagen:${dt(h)}`, `DTEND;TZID=Europe/Copenhagen:${dt(h + 1)}`,
        `SUMMARY:${title}`, `LOCATION:${business.legalName}\\, ${business.street}\\, ${business.postalCode} ${business.city}`,
        `DESCRIPTION:${en ? "Requested appointment. Knud Pedersen confirms the time by email." : "Forespurgt møde. Knud Pedersen bekræfter tiden på e-mail."}`, "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    return `data:text/calendar;charset=utf-8,${encodeURIComponent(body)}`;
}
