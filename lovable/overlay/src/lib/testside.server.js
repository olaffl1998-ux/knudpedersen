import { ip, hash, maaProeve, srv } from "./admin-core.server";
import { bagefter } from "./gemt.server";
import { LOGO } from "@/lib/site";

/**
 * TESTTILSTAND – hele den offentlige side er lukket for andre end inviterede. Tilstanden og adgangskoden ligger i databasen
 * og styres i /admin/testtilstand. Kan databasen ikke svare, er siden lukket. Adgangen huskes i en httpOnly-cookie, der er
 * underskrevet med en nøgle, som skiftes, når adgangskoden ændres.
 */
const PAS = "__Host-kp-test";
const DAG = 86400;
let gemt = null, hentet = 0, igang = 0;

export async function tilstand(frisk) {
  const alder = Date.now() - hentet;
  if (gemt && !frisk && alder < 30_000) return gemt;
  // Er siden åben for alle (lanceret), svares der straks, og det nye hentes bagefter. I testtilstand ventes der altid på svaret,
  // så en ny adgangskode lukker de gamle ude inden for 30 sekunder
  if (gemt && gemt.til === false && !frisk && alder < 600_000 && (Date.now() - igang < 5000 || bagefter(() => { igang = Date.now(); return hentTilstand(); }))) return gemt;
  return hentTilstand();
}
async function hentTilstand() {
  const r = await srv("srv_testside", {}).catch(() => ({ ok: false }));
  igang = 0;
  if (r.ok && r.data) { gemt = r.data; hentet = Date.now(); return gemt; }
  return gemt ?? { til: true, noegle: null, kodeSat: false, ukendt: true };
}
export const glemTilstand = () => { gemt = null; };

const underskriv = async (noegle, udloeb) => {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(noegle), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`testside.${udloeb}`)))].map((x) => x.toString(16).padStart(2, "0")).join("");
};
const ens = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const laesPas = (request) => (request.headers.get("cookie") || "").split(/;\s*/).find((c) => c.startsWith(`${PAS}=`))?.slice(PAS.length + 1) || "";
async function gyldigt(pas, noegle) {
  const [udloeb, sig] = pas.split(".");
  return !!noegle && !!sig && +udloeb > Date.now() / 1000 && ens(sig, await underskriv(noegle, udloeb));
}
async function nytPas(noegle, sek) {
  const u = Math.floor(Date.now() / 1000) + sek;
  return `${PAS}=${u}.${await underskriv(noegle, u)}; Path=/; Max-Age=${sek}; HttpOnly; Secure; SameSite=Lax`;
}
/** Den, der er logget ind i admin, kan også se testsiden */
export async function pasTilAdmin(request) {
  const s = await tilstand();
  if (!s.til || !s.noegle || (await gyldigt(laesPas(request), s.noegle))) return null;
  return nytPas(s.noegle, DAG / 2);
}
/** Må denne forespørgsel bruge den offentlige side? */
export async function harAdgang(request) {
  const s = await tilstand();
  if (!s.til) return true;
  const p = laesPas(request);
  // Er adgangskoden lige ændret, kan den huskede nøgle være for gammel. Spørg derfor databasen igen, før nogen afvises
  return !!p && ((await gyldigt(p, s.noegle)) || (await gyldigt(p, (await tilstand(true)).noegle)));
}

/** Admin har sit eget login. Serverfunktionerne kontrollerer adgangen hver for sig, og robots.txt skal kunne læses af søgemaskiner */
const AABEN = /^\/(admin(\/|$)|_serverFn(\/|$)|robots\.txt$|(assets|fonts|logo)\/|favicon\.ico$|icon|apple-touch-icon|site\.webmanifest$)/;

/** En offentlig side bruger tre opslag: testtilstand, varer og indhold. De hentes på samme tid, så siden kun venter på databasen én gang */
const SIDE = /^\/(?!admin(\/|$)|_serverFn|api\/|assets\/|fonts\/|logo\/|billeder\/|brands\/|video\/)[^.]*$/;
const klargoer = () => Promise.all([tilstand(), import("./katalog.server").then((m) => m.katalog()), import("./indhold.server").then((m) => m.indhold())]).catch(() => null);

/** null = lad forespørgslen fortsætte. Ellers et svar, der lukker siden */
export async function vagt(request) {
  const url = new URL(request.url);
  if (url.pathname === "/testside" && request.method === "POST") return tjekKode(request, url);
  if (SIDE.test(url.pathname) && request.method === "GET") await klargoer();
  if (AABEN.test(url.pathname) || (await harAdgang(request))) return null;
  if (request.method !== "GET" && request.method !== "HEAD") return new Response("Testsiden er lukket", { status: 401, headers: HOVED });
  return side(url.pathname + url.search, "", 401);
}
/** Sidens svar må aldrig gemmes undervejs, så længe den er lukket for andre */
export async function luk(response) {
  if (!(await tilstand()).til) return;
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  if (/text\/html|json|xml|calendar/.test(response.headers.get("content-type") || "")) response.headers.set("Cache-Control", "private, no-store");
}

const LUKKET = "Der er ikke valgt en adgangskode til testsiden endnu. Den vælges i admin under Testtilstand.";
async function tjekKode(request, url) {
  const fra = request.headers.get("origin");
  if (fra && fra !== "null" && new URL(fra).host !== (request.headers.get("host") || url.host)) return new Response("Afvist", { status: 403, headers: HOVED });
  const f = await request.formData().catch(() => new FormData());
  const kode = String(f.get("kode") || "").slice(0, 72);
  const oensket = String(f.get("til") || "/").slice(0, 500);
  // Kun adresser på denne side, aldrig videre til en fremmed
  const til = /^\/(?![/\\])/.test(oensket) && new URL(oensket, url).host === url.host ? oensket : "/";
  const n = `test:${await hash(ip())}`;
  try {
    if (!(await maaProeve(n, 10, 15, false))) return side(til, "Der har været for mange forsøg. Vent 15 minutter, og prøv igen.", 429);
    const r = await srv("srv_testside_tjek", { p_kode: kode });
    if (!r.ok) throw new Error("tjek");
    if (r.data !== true) { await maaProeve(n, 10, 15, true); return side(til, "Adgangskoden er forkert.", 401); }
    const s = await tilstand(true);
    return new Response(null, { status: 303, headers: { ...HOVED, Location: til, "Set-Cookie": await nytPas(s.noegle, 30 * DAG) } });
  } catch { return side(til, "Siden svarer ikke lige nu. Prøv igen om lidt.", 503); }
}

const HOVED = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "same-origin", "X-Frame-Options": "DENY" };
const esc = (t) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
async function side(til, fejl, status) {
  const s = gemt?.kodeSat ? gemt : await tilstand(true); // er adgangskoden lige valgt?
  const form = s.kodeSat || fejl
    ? `<form method="post" action="/testside"><input type="hidden" name="til" value="${esc(til)}"><label for="k">Adgangskode</label><input id="k" name="kode" type="password" required autocomplete="current-password" autofocus${fejl ? ' aria-invalid="true" aria-describedby="f"' : ""}>${fejl ? `<p id="f" role="alert">${esc(fejl)}</p>` : ""}<button>Fortsæt</button></form>`
    : `<p>${s.ukendt ? "Siden svarer ikke lige nu. Prøv igen om lidt." : LUKKET}</p>`;
  return new Response(`<!doctype html><html lang="da"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Testside | Knud Pedersen</title><link rel="icon" type="image/png" sizes="32x32" href="/icon-kp-32.png"><link rel="icon" type="image/png" sizes="96x96" href="/icon-kp-96.png"><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px 16px;background:#F6F1EA;color:#1f1a17;font:300 16px/1.6 Inter,system-ui,sans-serif}
main{width:100%;max-width:420px;background:#fff;border:1px solid #e3dacd;padding:36px 28px;text-align:center}img{display:block;margin:0 auto 20px}h1{font:400 32px/1.2 "Cormorant Garamond",Georgia,serif;margin:0 0 12px}p{margin:0 0 16px}
form{text-align:left;margin-top:24px}label{display:block;font-weight:500;margin-bottom:6px}input{width:100%;min-height:48px;padding:0 14px;border:1px solid #8a7f72;font:inherit;background:#fff;color:inherit}input:focus-visible,button:focus-visible,a:focus-visible{outline:3px solid #8a6a35;outline-offset:2px}
#f{color:#9b1c1c;margin:8px 0 0}button{width:100%;min-height:48px;margin-top:16px;border:0;background:#1f1a17;color:#fff;font:inherit;font-weight:500;cursor:pointer}small{display:block;margin-top:24px;font-size:14px;color:#5c5248}a{color:inherit}</style></head>
<body><main><img src="${LOGO.dark}" width="66" height="88" alt="Knud Pedersen"><h1>Testside</h1><p>Siden er under opbygning og kun åben for inviterede.</p>${form}<small>Leder du efter butikken? Besøg <a href="https://knudpedersen.dk">knudpedersen.dk</a>, eller ring 86 12 17 99.</small></main></body></html>`,
    { status, headers: { ...HOVED, "Content-Type": "text/html; charset=utf-8" } });
}

/** ---- Mails: alt, siden sender, skal gennem disse to. I testtilstand sendes der kun til de godkendte testadresser ---- */
export async function maaSende(til, type, opsat, henvendelse) {
  const r = await srv("srv_mail_start", { p_til: til, p_type: type, p_opsat: opsat, p_henvendelse: henvendelse ?? null }).catch(() => ({ ok: false }));
  return r.ok ? r.data : null; // kan databasen ikke svare, sendes der ikke
}
export const mailSlut = (id, ok) => srv("srv_mail_slut", { p_id: id, p_ok: ok }).catch(() => null);

