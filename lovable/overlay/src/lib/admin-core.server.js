import { deleteCookie, getCookie, getRequestHeader, setCookie, setResponseHeader } from "@tanstack/react-start/server";

/**
 * ADMIN – kun på serveren. Loginet ligger i httpOnly-cookies, som browserens kode ikke kan læse.
 * Alle opslag sker med brugerens eget login, så databasens egne regler (row level security) altid gælder.
 * Service-nøglen bruges kun til login-spærring, oprettelse fra en invitation, de offentlige formularer/besøgskort og tælling af fejl.
 */
const A = "__Host-kp-a";
const R = "__Host-kp-r";
const AKTIV = "__Host-kp-aktiv";
/** Automatisk log ud efter 30 minutter uden aktivitet */
const INAKTIV = 30 * 60;
const COOKIE = { httpOnly: true, secure: true, sameSite: "strict", path: "/" };

function env() {
  const e = globalThis.process?.env ?? {};
  const url = (e.SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
  const pub = e.SUPABASE_PUBLISHABLE_KEY || e.SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const srv = e.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !pub) throw new Error("Databasen er ikke sat op");
  return { url, pub, srv };
}

/** Ét kald til databasen eller loginet. Fejler aldrig med en undtagelse ved et afvist kald, kun ved netværksfejl */
export async function kald(path, { method = "GET", token, service, body, headers = {} } = {}) {
  const { url, pub, srv } = env();
  if (service && !srv) throw new Error("Serverens nøgle mangler");
  const key = service ? srv : pub;
  const h = { apikey: key, "Content-Type": "application/json", ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  else if (key.startsWith("ey")) h.Authorization = `Bearer ${key}`;
  const res = await fetch(url + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(20_000) });
  const t = await res.text();
  let data = null;
  try { data = t ? JSON.parse(t) : null; } catch { data = null; }
  return { ok: res.ok, status: res.status, data };
}
/** Lægger en fil i billedlageret med brugerens eget login. Navnene er tilfældige, så filen kan gemmes i browseren i et år */
export async function lager(sti, indhold, type, token) {
  const { url, pub } = env();
  return fetch(`${url}/storage/v1/object/${sti}`, { method: "POST", headers: { apikey: pub, Authorization: `Bearer ${token}`, "Content-Type": type, "Cache-Control": "max-age=31536000", "x-upsert": "false" }, body: indhold, signal: AbortSignal.timeout(60_000) });
}
export const srv = (fn, args) => kald(`/rest/v1/rpc/${fn}`, { method: "POST", service: true, body: args });

export const claims = (t) => {
  try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)))); } catch { return {}; }
};

export function gemLogin(s) {
  setCookie(A, s.access_token, { ...COOKIE, maxAge: 60 * 60 * 12 });
  setCookie(R, s.refresh_token, { ...COOKIE, maxAge: 60 * 60 * 12 });
  aktiv();
}
export const aktiv = () => setCookie(AKTIV, "1", { ...COOKIE, maxAge: INAKTIV });
export function sletLogin() {
  for (const n of [A, R, AKTIV]) deleteCookie(n, COOKIE);
}

/** Brugerens login-nøgle. Fornys selv, når den er ved at udløbe. null = ikke logget ind eller logget ud ved inaktivitet */
export async function token() {
  setResponseHeader("Cache-Control", "no-store, private"); // svar med kundeoplysninger må aldrig gemmes undervejs
  let t = getCookie(A);
  const r = getCookie(R);
  if (!t || !r) return null;
  if (!getCookie(AKTIV)) {
    await kald("/auth/v1/logout?scope=local", { method: "POST", token: t }).catch(() => null);
    sletLogin();
    return null;
  }
  if ((claims(t).exp ?? 0) * 1000 < Date.now() + 60_000) {
    const n = await kald("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: r } });
    if (!n.ok || !n.data?.access_token) { sletLogin(); return null; }
    gemLogin(n.data);
    t = n.data.access_token;
  }
  return t;
}

export const ip = () => getRequestHeader("cf-connecting-ip") || getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() || "ukendt";
export async function hash(t) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
/** true, hvis der stadig må prøves. tael = læg ét forsøg til */
export async function maaProeve(noegle, maks, minutter, tael) {
  const r = await srv("srv_forsoeg", { p_noegle: noegle, p_maks: maks, p_minutter: minutter, p_taeller: tael });
  if (!r.ok) throw new Error("Spærringen svarer ikke");
  return r.data === true;
}

const FEJL = "Noget gik galt. Prøv igen om lidt.";
/** Kalder en funktion i databasen med brugerens login. Databasen afgør selv, om brugeren må */
export async function rpc(fn, args = {}) {
  const t = await token();
  if (!t) return { ok: false, logind: true, fejl: "Du er logget ud. Log ind igen." };
  aktiv();
  const r = await kald(`/rest/v1/rpc/${fn}`, { method: "POST", token: t, body: args });
  return svar(r, fn);
}
export async function hent(path) {
  const t = await token();
  if (!t) return { ok: false, logind: true, fejl: "Du er logget ud. Log ind igen." };
  aktiv();
  return svar(await kald(`/rest/v1/${path}`, { token: t }), path.split("?")[0]);
}
/** Tæller en fejl til forsidens "System". Kun sted og fejlkode gemmes, aldrig kundeoplysninger */
export const noterFejl = (sted, kode) => srv("srv_fejl", { p_sted: sted, p_kode: String(kode ?? "") }).catch(() => null);
async function svar(r, sted) {
  if (r.ok) return { ok: true, data: r.data };
  const m = r.data?.message || "";
  if (m === "BEKRAEFT_LOGIN") return { ok: false, bekraeft: true, fejl: "Bekræft dit login for at fortsætte." };
  if (r.status === 401) return { ok: false, logind: true, fejl: "Du er logget ud. Log ind igen." };
  // Databasens egne beskeder er skrevet på dansk til brugeren. Tekniske fejl vises ikke
  if ((r.data?.code === "42501" && !/permission denied|row-level/i.test(m)) || r.data?.code === "P0001") return { ok: false, fejl: m };
  if (r.data?.code === "42501") return { ok: false, fejl: "Du har ikke adgang til det." };
  console.error("admin-kald fejlede", r.status, r.data?.code);
  await noterFejl(`admin: ${sted}`, r.data?.code || r.status);
  return { ok: false, fejl: FEJL };
}

export async function mig() {
  const r = await rpc("adm_mig");
  return r.ok ? r.data : { adgang: false, fejl: r.logind ? undefined : r.fejl };
}
export async function faktorer(t) {
  const u = await kald("/auth/v1/user", { token: t });
  return (u.data?.factors ?? []).filter((f) => f.factor_type === "totp");
}
/** Samme regel som i databasen: er loginet bekræftet inden for de sidste 5 minutter? Et link fra "glemt adgangskode" gælder i 15 minutter */
export function frisk(t, harFaktor, ogGendan) {
  const amr = claims(t).amr ?? [], nu = Date.now() / 1000;
  return amr.some((a) => (a.method === (harFaktor ? "totp" : "password") && a.timestamp > nu - 300) || (ogGendan && !harFaktor && ["recovery", "otp"].includes(a.method) && a.timestamp > nu - 900));
}
/** Prøver koden mod alle brugerens godkendte telefoner. Giver et nyt login med tofaktor, når koden passer */
export async function proevKode(t, kode, kunFaktor) {
  const liste = kunFaktor ? [{ id: kunFaktor }] : (await faktorer(t)).filter((f) => f.status === "verified");
  for (const f of liste) {
    const c = await kald(`/auth/v1/factors/${f.id}/challenge`, { method: "POST", token: t, body: {} });
    if (!c.ok) continue;
    const v = await kald(`/auth/v1/factors/${f.id}/verify`, { method: "POST", token: t, body: { challenge_id: c.data.id, code: kode } });
    if (v.ok && v.data?.access_token) return v.data;
  }
  return null;
}
export const tilstand = async () => {
  const { url, pub, srv: s } = env();
  const [login, db] = await Promise.all([kald("/auth/v1/settings").catch(() => ({ ok: false })), srv("srv_invitation", { p_token: "tjek" }).catch(() => ({ ok: false }))]);
  return { server: !!(url && pub && s), login: login.ok, oprettelseLukket: !!login.data?.disable_signup, database: db.ok };
};
