import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { AddToCalendar } from "@/components/BookingFlow";
import { fmtDate, fmtTime } from "@/data/hours";
import { directions } from "@/lib/calendar";
import { LOGO, business } from "@/lib/site";
import kortCss from "@/styles/kort.css?url";

/** Fælles for /besoeg/… og /en/visit-card/…: aldrig i søgemaskiner, aldrig gemt undervejs, og adressen sendes ikke til andre sider */
export const kortSide = (en) => ({
  head: () => ({ meta: [{ title: en ? "Your visit | Knud Pedersen" : "Dit besøg | Knud Pedersen" }, { name: "robots", content: "noindex, nofollow" }, { name: "referrer", content: "no-referrer" }], links: [{ rel: "stylesheet", href: kortCss }] }),
  headers: () => ({ "Cache-Control": "no-store, private", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" }),
});

/** Digitalt besøgskort. Viser aldrig kundens telefon, e-mail eller interne noter */
export default function VisitCard({ k, kort, en }) {
  const T = (da, e) => (en ? e : da);
  const router = useRouter();
  // Opdateres, når kunden åbner kortet igen, så en flyttet eller aflyst tid vises
  useEffect(() => { const f = () => { if (document.visibilityState === "visible") router.invalidate(); }; document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, [router]);
  const ring = <a className="btn btn--outline" href={`tel:${business.phoneE164}`}>{T("Ring", "Call")}</a>;
  const logo = <img src={LOGO.dark} width={83} height={110} alt="Knud Pedersen" />;
  if (!k) return (
    <div className="kort"><div className="kort__ark">{logo}<h1>{T("Kortet findes ikke længere", "This card is no longer available")}</h1><p>{T("Kortet udløber dagen efter besøget. Ring til os, hvis du har spørgsmål.", "The card expires the day after the visit. Call us if you have any questions.")}</p><div className="kort__knapper">{ring}<a className="btn" href={en ? "/en" : "/"}>{T("Til hjemmesiden", "To the website")}</a></div></div></div>
  );
  const ok = k.status === "Bekræftet", af = k.status === "Aflyst";
  return (
    <div className="kort"><div className="kort__ark">
      {logo}
      <p className={`kort__status${ok ? " er-ok" : af ? " er-af" : ""}`}>{ok ? T("Bekræftet", "Confirmed") : af ? T("Aflyst", "Cancelled") : T("Afventer bekræftelse", "Awaiting confirmation")}</p>
      <h1>{af ? <s>{fmtDate(k.dato, en)}</s> : fmtDate(k.dato, en)}<span>{af ? <s>{T("kl.", "at")} {fmtTime(k.tid, en)}</s> : <>{T("kl.", "at")} {fmtTime(k.tid, en)}</>}</span></h1>
      <p>{ok ? T("Din tid er bekræftet. Vi glæder os til at se dig.", "Your appointment is confirmed. We look forward to seeing you.") : af ? T("Tiden er aflyst. Ring til os, hvis du vil finde en ny.", "The appointment is cancelled. Call us if you would like to find a new time.") : T("Vi har modtaget din booking. Kortet opdateres, når tiden er bekræftet.", "We have received your booking. This card updates when the time is confirmed.")}</p>
      <dl>
        {k.produkt && <div><dt>{T("Om", "About")}</dt><dd>{k.produkt}</dd></div>}
        <div><dt>{T("Sted", "Place")}</dt><dd>{business.name}<br />{business.street}<br />{business.postalCode} {business.city}</dd></div>
      </dl>
      {!af && <AddToCalendar visit={{ date: k.dato, time: k.tid, what: k.produkt, confirmed: ok, en, minutes: k.varighed, id: kort.slice(0, 16) }} href={`/api/besoeg/${kort}?ics=1`} />}
      <div className="kort__knapper"><a className="btn" href={directions} target="_blank" rel="noopener noreferrer">{T("Find vej", "Get directions")}</a>{ring}</div>
    </div></div>
  );
}
