import { getRequestUrl } from "@tanstack/react-start/server";
import { fmtDate, fmtTime } from "@/data/hours";
import { visitIcs } from "@/lib/calendar";
import { LOGO, business } from "@/lib/site";
import { srv } from "./admin-core.server";
import { omBesoeg } from "./server-fns";
import { maaSende, mailSlut } from "./testside.server";

/**
 * MAILS OM BOOKINGER OG HENVENDELSER. Neutral skabelon med butikkens navn og logo, aldrig Rolex-materiale eller interne noter.
 * Der sendes først, når både nøglen (RESEND_API_KEY) og afsenderen (MAIL_FRA) er sat som hemmeligheder på serveren.
 * Alt går gennem maaSende, så testtilstand gælder, og hver mail bliver logget på bookingen med sin rigtige status.
 */
const env = () => globalThis.process?.env ?? {};
export const mailOpsat = () => !!(env().RESEND_API_KEY && env().MAIL_FRA);
const TYPER = { butik: "Ny booking (til butikken)", modtaget: "Booking modtaget", bekraeftet: "Booking bekræftet", flyttet: "Booking flyttet", aflyst: "Booking aflyst", henv_butik: "Ny henvendelse (til butikken)", kvittering: "Kvittering for henvendelse" };
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const enLinje = (t) => String(t ?? "").replace(/[\r\n]+/g, " ");

async function send({ til, emne, html, tekst, ics }) {
  const e = env();
  const r = await fetch(`${e.MAIL_API || "https://api.resend.com"}/emails`, {
    method: "POST",
    headers: { Authorization: `Bearer ${e.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: e.MAIL_FRA, to: [til], reply_to: business.email, subject: enLinje(emne), html, text: tekst, ...(ics ? { attachments: [{ filename: "knud-pedersen.ics", content: btoa(String.fromCharCode(...new TextEncoder().encode(ics))) }] } : {}) }),
    signal: AbortSignal.timeout(8000),
  });
  return r.ok;
}

/** Rammen om alle mails. Tabel og faste farver, fordi mange mailprogrammer ikke kan andet */
function skabelon({ en, titel, tekst, raekker, knap, slut, origin }) {
  const td = "padding:8px 0;border-top:1px solid #e3dacd;font:16px/1.5 Arial,sans-serif;color:#1f1a17;vertical-align:top";
  return `<!doctype html><html lang="${en ? "en" : "da"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(titel)}</title></head><body style="margin:0;background:#F6F1EA">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F1EA"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e3dacd"><tr><td style="padding:32px 24px">
<p style="margin:0 0 24px;text-align:center"><img src="${origin}${LOGO.dark}" width="66" height="88" alt="Knud Pedersen" style="border:0"></p>
<h1 style="margin:0 0 16px;font:400 28px/1.25 Georgia,serif;color:#1f1a17">${esc(titel)}</h1>
<p style="margin:0 0 20px;font:16px/1.6 Arial,sans-serif;color:#1f1a17">${esc(tekst)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px">${raekker.map(([k, v]) => `<tr><td width="110" style="${td};color:#5c5248">${esc(k)}</td><td style="${td}">${esc(v)}</td></tr>`).join("")}</table>
${knap ? `<p style="margin:0 0 24px"><a href="${esc(knap[1])}" style="display:inline-block;padding:14px 24px;background:#1f1a17;color:#ffffff;text-decoration:none;font:bold 15px/1.2 Arial,sans-serif">${esc(knap[0])}</a></p>` : ""}
<p style="margin:0;font:14px/1.6 Arial,sans-serif;color:#5c5248">${esc(slut)}</p>
</td></tr></table></td></tr></table></body></html>`;
}

/** Selve ordlyden. b er data fra srv_booking_mail, og kun kundens egne oplysninger er med */
export function byg(type, b, origin) {
  const en = type !== "butik" && b.en, T = (da, e) => (en ? e : da);
  const dag = fmtDate(b.dato, en, { year: true }), kl = fmtTime(b.tid, en), sted = `${business.name}, ${business.street}, ${business.postalCode} ${business.city}`;
  const om = b.rolex ? "" : omBesoeg({ ...b, en });
  if (type === "butik") {
    const titel = "Ny booking på hjemmesiden";
    const raekker = [["Dato", dag], ["Tid", `kl. ${kl}`], ["Navn", b.navn], ["Formål", b.formaal || "Ikke oplyst"], ["Kilde", b.kilde]];
    const tekst = "En kunde har booket en tid, som venter på jeres bekræftelse.", knap = ["Åbn bookingen i admin", `${origin}/admin/bookinger?id=${b.id}`], slut = "Kundens telefon, e-mail og besked kan ses, når du er logget ind.";
    return { emne: `Ny booking: ${dag} kl. ${kl}`, html: skabelon({ titel, tekst, raekker, knap, slut, origin }), tekst: [titel, "", tekst, "", ...raekker.map((x) => x.join(": ")), "", `${knap[0]}: ${knap[1]}`, "", slut].join("\n") };
  }
  const venter = b.status !== "Bekræftet";
  const [emne, titel, tekst] = {
    modtaget: [T("Vi har modtaget din booking", "We have received your booking"), T("Tak, vi har modtaget din booking", "Thank you, we have received your booking"), T("Tiden er foreløbig. Vi skriver til dig, når den er bekræftet.", "The time is provisional. We will write to you when it is confirmed.")],
    bekraeftet: [T("Din tid er bekræftet", "Your appointment is confirmed"), T("Din tid er bekræftet", "Your appointment is confirmed"), T("Vi glæder os til at se dig.", "We look forward to seeing you.")],
    flyttet: [T("Din tid er flyttet", "Your appointment has been moved"), T("Din tid er flyttet", "Your appointment has been moved"), venter ? T("Her er den nye tid. Vi skriver til dig, når den er bekræftet.", "Here is the new time. We will write to you when it is confirmed.") : T("Her er din nye tid. Vi glæder os til at se dig.", "Here is your new time. We look forward to seeing you.")],
    aflyst: [T("Din tid er aflyst", "Your appointment is cancelled"), T("Din tid er aflyst", "Your appointment is cancelled"), T("Tiden herunder er aflyst. Ring til os, hvis du vil finde en ny.", "The appointment below is cancelled. Call us if you would like to find a new time.")],
  }[type];
  const raekker = [[T("Dato", "Date"), dag], [T("Tid", "Time"), en ? kl : `kl. ${kl}`], [T("Sted", "Place"), sted], ...(om ? [[T("Om", "About"), om]] : [])];
  const knap = b.kort ? [T("Åbn dit besøgskort", "Open your visit card"), `${origin}${en ? "/en/visit-card/" : "/besoeg/"}${b.kort}`] : null;
  const slut = T(`Har du spørgsmål, eller passer tiden ikke? Ring på ${business.phone}.`, `Questions, or does the time not suit you? Call +45 ${business.phone}.`);
  const hej = T(`Hej ${b.navn}`, `Dear ${b.navn}`);
  return {
    emne: `${emne} | Knud Pedersen`, html: skabelon({ en, titel, tekst: `${hej}. ${tekst}`, raekker, knap, slut, origin }), tekst: [titel, "", `${hej}. ${tekst}`, "", ...raekker.map((x) => x.join(": ")), "", ...(knap ? [`${knap[0]}: ${knap[1]}`, ""] : []), slut, "", business.name].join("\n"),
    ics: type === "aflyst" ? null : visitIcs({ date: b.dato, time: b.tid, what: om, confirmed: !venter, en: !!en, minutes: b.varighed, id: b.kort?.slice(0, 16) || b.id }),
  };
}

/** Mails om henvendelser. Kundens besked sendes aldrig med, så den kun kan læses, når man er logget ind */
export function bygBesked(type, b, origin) {
  if (type === "henv_butik") {
    const titel = "Ny henvendelse på hjemmesiden", raekker = [["Type", b.type], ["Navn", b.navn]], tekst = "En kunde har skrevet til butikken.", knap = ["Åbn henvendelsen i admin", `${origin}/admin/henvendelser?id=${b.id}`], slut = "Kundens besked, telefon og e-mail kan ses, når du er logget ind.";
    return { emne: `Ny henvendelse: ${b.type}`, html: skabelon({ titel, tekst, raekker, knap, slut, origin }), tekst: [titel, "", tekst, "", ...raekker.map((x) => x.join(": ")), "", `${knap[0]}: ${knap[1]}`, "", slut].join("\n") };
  }
  const T = (da, e) => (b.en ? e : da);
  const titel = T("Tak for din besked", "Thank you for your message"), tekst = T("Tak, vi har modtaget din besked og svarer hurtigst muligt.", "Thank you, we have received your message and will reply as soon as possible.");
  const raekker = [[T("Butik", "Store"), `${business.name}, ${business.street}, ${business.postalCode} ${business.city}`]], slut = T(`Haster det, så ring på ${business.phone}.`, `If it is urgent, call +45 ${business.phone}.`), hej = T(`Hej ${b.navn}`, `Dear ${b.navn}`);
  return { emne: `${titel} | Knud Pedersen`, html: skabelon({ en: b.en, titel, tekst: `${hej}. ${tekst}`, raekker, slut, origin }), tekst: [titel, "", `${hej}. ${tekst}`, "", slut, "", business.name].join("\n") };
}

/** Sender mails om en booking eller henvendelse og logger dem på den. Svarer med, hvordan det gik: "sendt", "ikke sendt" eller "ingen" */
async function sendTil(fn, id, typer, bygger, maaKunde) {
  const r = await srv(fn, { p_id: id });
  if (!r.ok || !r.data) return {};
  const b = { ...r.data, id }, origin = getRequestUrl().origin;
  return Object.fromEntries(await Promise.all(typer.map(async (type) => {
    const butik = type === "butik" || type === "henv_butik", til = butik ? b.butik : b.til;
    // Uden en adresse, eller når mødet er overstået, er der ikke noget at sende
    if (!til || (!butik && !maaKunde(b))) return [type, "ingen"];
    const nr = await maaSende(til, TYPER[type], mailOpsat(), id);
    if (!nr) return [type, "ikke sendt"];
    let ok = false;
    try { ok = await send({ til, ...bygger(type, b, origin) }); } catch { ok = false; }
    await mailSlut(nr, ok);
    return [type, ok ? "sendt" : "ikke sendt"];
  })));
}
export const mailBooking = (id, typer) => sendTil("srv_booking_mail", id, typer, byg, (b) => b.kommer);
export const mailBesked = (id) => sendTil("srv_besked_mail", id, ["henv_butik", "kvittering"], bygBesked, () => true);
