import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/** Serverfunktioner til /admin. Al kode herunder kører kun på serveren (admin-core.server.js) */
const core = () => import("./admin-core.server");
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const kode = z.string().trim().regex(/^\d{6}$/);
const adgangskode = z.string().min(12).max(200);
const LAAST = "Der har været for mange forsøg. Vent 15 minutter, og prøv igen.";
const FORKERT = "E-mail eller adgangskode er forkert.";
const KODEFEJL = "Koden passer ikke. Vent på en ny kode i appen, og prøv igen.";
const BEKRAEFT = { ok: false, bekraeft: true, fejl: "Bekræft dit login for at fortsætte." };
const kunTal = (s) => String(s ?? "").replace(/\s/g, "");

export const hentMig = createServerFn({ method: "GET" }).handler(async () => {
  const m = await (await core()).mig();
  if (m.adgang) await aabnTestside();
  return m;
});
/** Den, der er logget ind i admin, kan også se den lukkede testside */
async function aabnTestside() {
  const [{ pasTilAdmin }, { getRequest, setResponseHeader, getResponseHeader }] = await Promise.all([import("./testside.server"), import("@tanstack/react-start/server")]);
  const pas = await pasTilAdmin(getRequest());
  if (!pas) return;
  const foer = getResponseHeader("Set-Cookie");
  setResponseHeader("Set-Cookie", [...(Array.isArray(foer) ? foer : foer ? [foer] : []), pas]);
}

export const logInd = createServerFn({ method: "POST" })
  .validator(z.object({ email: z.string().max(200), password: z.string().max(200) }))
  .handler(async ({ data }) => {
    const c = await core();
    const email = data.email.trim().toLowerCase();
    if (!EMAIL.test(email) || !data.password) return { ok: false, fejl: FORKERT };
    const ip = await c.hash(c.ip());
    if (!(await c.maaProeve(`e:${email}`, 5, 15, false)) || !(await c.maaProeve(`ip:${ip}`, 20, 15, false))) return { ok: false, fejl: LAAST };
    const r = await c.kald("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password: data.password } });
    if (!r.ok || !r.data?.access_token) {
      if (r.status >= 500) return { ok: false, fejl: "Loginet svarer ikke lige nu. Prøv igen om lidt." };
      await Promise.all([c.maaProeve(`e:${email}`, 5, 15, true), c.maaProeve(`ip:${ip}`, 20, 15, true), c.srv("srv_log", { p_handling: "login fejlede", p_detaljer: { email } })]);
      return { ok: false, fejl: FORKERT };
    }
    await c.srv("srv_nulstil_forsoeg", { p_noegle: `e:${email}` });
    c.gemLogin(r.data);
    const m = await c.kald("/rest/v1/rpc/adm_mig", { method: "POST", token: r.data.access_token, body: {} });
    if (m.data?.adgang) return { ok: true, videre: "/admin" };
    if (m.data?.tofaktor) return { ok: true, videre: "/admin/to-trin" };
    await c.kald("/auth/v1/logout?scope=local", { method: "POST", token: r.data.access_token });
    c.sletLogin();
    return { ok: false, fejl: m.ok ? "Din adgang er ikke aktiv. Tal med en, der har fuld adgang." : "Loginet svarer ikke lige nu. Prøv igen om lidt." };
  });

export const logUd = createServerFn({ method: "POST" }).handler(async () => {
  const c = await core();
  const t = await c.token().catch(() => null);
  if (t) await c.kald("/auth/v1/logout?scope=local", { method: "POST", token: t }).catch(() => null);
  c.sletLogin();
  return { ok: true };
});
/** Holder loginet i live, mens brugeren faktisk arbejder (kaldes højst hvert 5. minut) */
export const holdLogin = createServerFn({ method: "POST" }).handler(async () => {
  const c = await core();
  const t = await c.token();
  if (t) c.aktiv();
  return { ok: !!t };
});

/** Er brugeren i gang med tofaktortrinnet, og skal det sættes op, eller skal koden tastes? */
export const toTrinStatus = createServerFn({ method: "GET" }).handler(async () => {
  const c = await core();
  const t = await c.token();
  if (!t) return { trin: "login" };
  const m = await c.mig();
  return { trin: m.adgang ? "faerdig" : m.tofaktor === "kode" ? "kode" : m.tofaktor === "opsaet" ? "opsaet" : "login" };
});

/** Opretter en telefon. QR-koden tegnes her på serveren med butikkens skjold i midten */
export const tilfoejTelefon = createServerFn({ method: "POST" })
  .validator(z.object({ navn: z.string().trim().min(1).max(40) }))
  .handler(async ({ data }) => {
    const c = await core();
    const t = await c.token();
    if (!t) return { ok: false, logind: true, fejl: "Du er logget ud. Log ind igen." };
    const f = await c.faktorer(t);
    // Halvfærdige opsætninger ryddes væk. En ekstra telefon kræver, at man allerede er logget helt ind
    if (f.some((x) => x.status === "verified") && c.claims(t).aal !== "aal2") return { ok: false, fejl: "Bekræft først med den telefon, du allerede har." };
    // Er man helt logget ind, skal loginet bekræftes igen, før der kan tilføjes en telefon
    if ((await c.mig()).adgang && !c.frisk(t, f.some((x) => x.status === "verified"))) return BEKRAEFT;
    for (const x of f.filter((y) => y.status !== "verified")) await c.kald(`/auth/v1/factors/${x.id}`, { method: "DELETE", token: t });
    const r = await c.kald("/auth/v1/factors", { method: "POST", token: t, body: { factor_type: "totp", friendly_name: `${data.navn} ${Date.now().toString(36)}`, issuer: "Knud Pedersen" } });
    if (!r.ok || !r.data?.totp?.uri) return { ok: false, fejl: "Tofaktorlogin kunne ikke startes. Prøv igen om lidt." };
    const { qrMedSkjold } = await import("./admin-qr.server");
    return { ok: true, id: r.data.id, qr: qrMedSkjold(r.data.totp.uri), hemmelig: r.data.totp.secret };
  });

export const bekraeftKode = createServerFn({ method: "POST" })
  .validator(z.object({ kode: z.preprocess(kunTal, z.string().max(12)), id: z.string().uuid().optional() }))
  .handler(async ({ data }) => {
    const c = await core();
    const t = await c.token();
    if (!t) return { ok: false, logind: true, fejl: "Du er logget ud. Log ind igen." };
    const n = `t:${c.claims(t).sub}`;
    if (!(await c.maaProeve(n, 5, 15, false))) return { ok: false, fejl: LAAST };
    const s = kode.safeParse(data.kode).success ? await c.proevKode(t, data.kode, data.id) : null;
    if (!s) { await c.maaProeve(n, 5, 15, true); return { ok: false, fejl: KODEFEJL }; }
    await c.srv("srv_nulstil_forsoeg", { p_noegle: n });
    c.gemLogin(s);
    return { ok: true, videre: "/admin" };
  });
export const mineTelefoner = createServerFn({ method: "GET" }).handler(async () => {
  const c = await core();
  const t = await c.token();
  return t ? (await c.faktorer(t)).filter((f) => f.status === "verified").map((f) => ({ id: f.id, navn: (f.friendly_name || "Telefon").replace(/ [0-9a-z]{7,9}$/, ""), oprettet: f.created_at })) : [];
});
export const fjernTelefon = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data }) => {
    const c = await core();
    const t = await c.token();
    if (!t) return { ok: false, logind: true, fejl: "Du er logget ud. Log ind igen." };
    const m = await c.mig();
    const f = (await c.faktorer(t)).filter((x) => x.status === "verified");
    if (m.fuld && f.length < 2) return { ok: false, fejl: "Du skal altid have mindst én telefon til tofaktorlogin. Tilføj en ny, før du fjerner denne." };
    if (!c.frisk(t, f.length > 0)) return BEKRAEFT;
    const r = await c.kald(`/auth/v1/factors/${data.id}`, { method: "DELETE", token: t });
    return r.ok ? { ok: true } : { ok: false, fejl: "Telefonen kunne ikke fjernes. Prøv igen." };
  });

/** Ny loginbekræftelse før rolleændringer, eksport og sletning: adgangskode og (hvis brugeren har det) tofaktorkode */
export const bekraeftIgen = createServerFn({ method: "POST" })
  .validator(z.object({ password: z.string().max(200), kode: z.preprocess(kunTal, z.string().max(12)) }))
  .handler(async ({ data }) => {
    const c = await core();
    const t = await c.token();
    if (!t) return { ok: false, logind: true, fejl: "Du er logget ud. Log ind igen." };
    const { sub, email } = c.claims(t);
    if (!(await c.maaProeve(`b:${sub}`, 5, 15, false))) return { ok: false, fejl: LAAST };
    const fejl = async (m) => { await c.maaProeve(`b:${sub}`, 5, 15, true); return { ok: false, fejl: m }; };
    const r = await c.kald("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password: data.password } });
    if (!r.ok || !r.data?.access_token) return fejl("Adgangskoden er forkert.");
    let ny = r.data;
    if ((await c.faktorer(ny.access_token)).some((f) => f.status === "verified")) {
      const s = await c.proevKode(ny.access_token, data.kode);
      if (!s) { await c.kald("/auth/v1/logout?scope=local", { method: "POST", token: ny.access_token }); return fejl(KODEFEJL); }
      ny = s;
    }
    await c.kald("/auth/v1/logout?scope=local", { method: "POST", token: t }).catch(() => null);
    c.gemLogin(ny);
    await c.srv("srv_nulstil_forsoeg", { p_noegle: `b:${sub}` });
    return { ok: true };
  });

/** Glemt adgangskode. Svaret er det samme, uanset om e-mailen findes */
export const glemtAdgangskode = createServerFn({ method: "POST" })
  .validator(z.object({ email: z.string().max(200) }))
  .handler(async ({ data }) => {
    const c = await core();
    const email = data.email.trim().toLowerCase();
    if (!EMAIL.test(email)) return { ok: false, fejl: "Skriv en gyldig e-mailadresse, fx navn@mail.dk." };
    const ip = await c.hash(c.ip());
    if (!(await c.maaProeve(`g:${email}`, 3, 60, true)) || !(await c.maaProeve(`gip:${ip}`, 10, 60, true))) return { ok: false, fejl: "Der er allerede sendt flere mails. Vent en time, og prøv igen." };
    // Uden en aktiv bruger sendes der ingen mail. Svaret er det samme, så ingen kan gætte, hvem der har en bruger
    if ((await c.srv("srv_har_bruger", { p_email: email })).data !== true) return { ok: true };
    const { maaSende, mailSlut } = await import("./testside.server");
    // Loginet sender selv mailen, så den er altid sat op. I testtilstand sendes den kun til en godkendt testadresse
    const mail = await maaSende(email, "Ny adgangskode", true);
    if (!mail) return { ok: true };
    const { getRequestUrl } = await import("@tanstack/react-start/server");
    const r = await c.kald(`/auth/v1/recover?redirect_to=${encodeURIComponent(getRequestUrl().origin + "/admin/ny-adgangskode")}`, { method: "POST", body: { email } });
    await mailSlut(mail, r.ok);
    return { ok: true };
  });
/** Linket fra mailen er åbnet: loginet gemmes som cookie, og nøglen fjernes fra adressen */
export const gendanStart = createServerFn({ method: "POST" })
  .validator(z.object({ access_token: z.string().max(6000).optional(), refresh_token: z.string().max(500).optional(), token_hash: z.string().max(500).optional() }))
  .handler(async ({ data }) => {
    const c = await core();
    let s = data.access_token && data.refresh_token ? data : null;
    if (!s && data.token_hash) { const r = await c.kald("/auth/v1/verify", { method: "POST", body: { type: "recovery", token_hash: data.token_hash } }); s = r.ok && r.data?.access_token ? r.data : null; }
    const u = s && (await c.kald("/auth/v1/user", { token: s.access_token }));
    if (!u?.ok) return { ok: false, fejl: "Linket er udløbet eller allerede brugt. Bed om et nyt." };
    c.gemLogin(s);
    return { ok: true, kode: (u.data.factors ?? []).some((f) => f.status === "verified") };
  });
export const gemAdgangskode = createServerFn({ method: "POST" })
  .validator(z.object({ password: z.string().max(200), kode: z.preprocess(kunTal, z.string().max(12)).optional() }))
  .handler(async ({ data }) => {
    const c = await core();
    let t = await c.token();
    if (!t) return { ok: false, logind: true, fejl: "Linket er udløbet. Bed om et nyt." };
    if (!adgangskode.safeParse(data.password).success) return { ok: false, fejl: "Adgangskoden skal være på mindst 12 tegn." };
    const n = `t:${c.claims(t).sub}`;
    const harFaktor = (await c.faktorer(t)).some((f) => f.status === "verified");
    if (!harFaktor || c.claims(t).aal === "aal2") { if (!c.frisk(t, harFaktor, true)) return BEKRAEFT; } else {
      if (!(await c.maaProeve(n, 5, 15, false))) return { ok: false, fejl: LAAST };
      const s = await c.proevKode(t, data.kode || "");
      if (!s) { await c.maaProeve(n, 5, 15, true); return { ok: false, fejl: KODEFEJL }; }
      c.gemLogin(s); t = s.access_token;
    }
    const r = await c.kald("/auth/v1/user", { method: "PUT", token: t, body: { password: data.password } });
    if (!r.ok) return { ok: false, fejl: kodeFejl(r) };
    await c.kald("/auth/v1/logout?scope=others", { method: "POST", token: t }).catch(() => null);
    await c.srv("srv_log", { p_handling: "adgangskode ændret", p_detaljer: { email: c.claims(t).email } });
    return { ok: true, videre: "/admin" };
  });
const kodeFejl = (r) => {
  const m = `${r.data?.error_code || r.data?.code || ""} ${r.data?.msg || r.data?.message || ""}`;
  if (/weak|pwned|leaked/i.test(m)) return "Adgangskoden er for nem at gætte eller findes i lister over lækkede adgangskoder. Vælg en anden.";
  if (/same/i.test(m)) return "Vælg en adgangskode, du ikke har brugt før.";
  return "Adgangskoden kunne ikke gemmes. Prøv igen.";
};

export const seInvitation = createServerFn({ method: "GET" })
  .validator(z.object({ token: z.string().max(100) }))
  .handler(async ({ data }) => { const c = await core(); const r = await c.srv("srv_invitation", { p_token: data.token }); return r.ok ? r.data : null; });
export const tagImodInvitation = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string().max(100), email: z.string().max(200), fornavn: z.string().max(80), efternavn: z.string().max(80), password: z.string().max(200) }))
  .handler(async ({ data }) => {
    const c = await core();
    const ip = await c.hash(c.ip());
    if (!(await c.maaProeve(`i:${ip}`, 10, 60, true))) return { ok: false, fejl: LAAST };
    const inv = (await c.srv("srv_invitation", { p_token: data.token })).data;
    if (!inv) return { ok: false, fejl: "Invitationen er udløbet eller allerede brugt. Bed om en ny." };
    const email = (inv.email || data.email).trim().toLowerCase();
    if (!EMAIL.test(email)) return { ok: false, fejl: "Skriv en gyldig e-mailadresse, fx navn@mail.dk." };
    if (!data.fornavn.trim()) return { ok: false, fejl: "Skriv dit fornavn." };
    if (!adgangskode.safeParse(data.password).success) return { ok: false, fejl: "Adgangskoden skal være på mindst 12 tegn." };
    const r = await c.kald("/auth/v1/admin/users", { method: "POST", service: true, body: { email, password: data.password, email_confirm: true, user_metadata: { kp_invitation: data.token } } });
    if (!r.ok) return { ok: false, fejl: /weak|pwned|leaked/i.test(JSON.stringify(r.data ?? "")) ? kodeFejl(r) : "Brugeren kunne ikke oprettes. Prøv igen, eller bed om en ny invitation." };
    await c.srv("srv_profilnavn", { p_user: r.data.id, p_fornavn: data.fornavn, p_efternavn: data.efternavn });
    const l = await c.kald("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password: data.password } });
    if (!l.ok) return { ok: true, videre: "/admin/login" };
    c.gemLogin(l.data);
    return { ok: true, videre: inv.tofaktor ? "/admin/to-trin" : "/admin" };
  });

/** De handlinger, admin må kalde i databasen. Databasen kontrollerer rettigheden igen i hver enkelt */
const TILLADT = ["adm_brugere", "adm_inviter", "adm_invitation_fortryd", "adm_skift_rolle", "adm_saet_rettighed", "adm_saet_slutdato", "adm_saet_aktiv", "adm_log_ud_alle", "adm_nulstil_tofaktor", "adm_fjern_bruger", "adm_log", "adm_henvendelse_opdater", "adm_henvendelse_slet", "adm_set_velkommen", "adm_besked_laest", "adm_testtilstand", "adm_testtilstand_saet", "adm_testside_kode", "adm_testadresse"];
export const adminKald = createServerFn({ method: "POST" })
  .validator(z.object({ fn: z.enum(TILLADT), args: z.record(z.string(), z.union([z.string().max(5000), z.number(), z.boolean(), z.null()])).default({}) }))
  .handler(async ({ data }) => (await core()).rpc(data.fn, data.args));

/** periode: "idag" eller "uge" (de næste 7 dage) giver netop de bookinger, forsiden har talt */
export const hentHenvendelser = createServerFn({ method: "GET" })
  .validator(z.object({ type: z.enum(["Booking", "Besked"]), periode: z.enum(["idag", "uge"]).optional() }))
  .handler(async ({ data }) => {
    const { addDays, dkNow, isoDate } = await import("@/data/hours");
    const n = dkNow(), u = addDays(n.y, n.m, n.d, 7), i = isoDate(n.y, n.m, n.d);
    const kun = !data.periode ? "&order=created_at.desc" : `${data.periode === "idag" ? `&date=eq.${i}` : `&date=gt.${i}&date=lte.${isoDate(u.y, u.m, u.d)}`}&status=neq.Aflyst&order=date.asc,time.asc`;
    return (await core()).hent(`henvendelser?select=id,created_at,mode,name,email,phone,purpose,variant,date,time,subject,brand,message,status,note,bekraeftet&mode=eq.${data.type}${kun}&limit=300`);
  });

/** Tallene til forsiden. Databasen sender kun det, rollen må se, og produkterne tælles her */
export const hentOverblik = createServerFn({ method: "GET" }).handler(async () => {
  const r = await (await core()).rpc("adm_overblik");
  if (!r.ok) return r;
  const { gennemgaaet, maaPris, ...d } = r.data;
  if (!gennemgaaet) return { ok: true, data: d };
  const { alleProdukter, produktTal } = await import("./admin-produkter.server");
  return { ok: true, data: { ...d, produkter: produktTal(alleProdukter(), gennemgaaet, maaPris) } };
});
/** Produkter, der mangler noget eller ikke er gennemgået i 90 dage */
export const hentProdukter = createServerFn({ method: "GET" })
  .validator(z.object({ vis: z.enum(["mangler", "gennemgang"]) }))
  .handler(async ({ data }) => {
    const c = await core();
    const m = await c.mig();
    if (!m.adgang || !m.rettigheder.includes("produkter.se")) return { ok: false, fejl: m.fejl || "Du har ikke adgang til produkter." };
    const g = await c.hent("kp_produkt_gennemgang?select=produkt_id,gennemgaaet&limit=5000");
    if (!g.ok) return g;
    const { alleProdukter, produktListe } = await import("./admin-produkter.server");
    return { ok: true, data: produktListe(alleProdukter(), g.data, data.vis, m.rettigheder.includes("priser.se")) };
  });
export const produktGennemgaaet = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().max(200) }))
  .handler(async ({ data }) => {
    const { alleProdukter } = await import("./admin-produkter.server");
    if (!alleProdukter().some((p) => p.id === data.id)) return { ok: false, fejl: "Produktet findes ikke længere." };
    return (await core()).rpc("adm_produkt_gennemgaaet", { p_id: data.id });
  });

export const eksporter = createServerFn({ method: "POST" })
  .validator(z.object({ type: z.enum(["Booking", "Besked"]) }))
  .handler(async ({ data }) => {
    const r = await (await core()).rpc("adm_eksport", { p_mode: data.type });
    if (!r.ok) return r;
    const felter = [["created_at", "Modtaget"], ["status", "Status"], ["name", "Navn"], ["email", "E-mail"], ["phone", "Telefon"], ["purpose", "Formål"], ["brand", "Mærke"], ["subject", "Om"], ["date", "Dato"], ["time", "Tid"], ["message", "Besked"], ["note", "Intern note"]];
    // Tekst, der begynder med = + - eller @, kan køre som en formel i Excel og får derfor en apostrof foran
    const celle = (v) => `"${String(v ?? "").replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""')}"`;
    return { ok: true, antal: r.data.length, csv: "\ufeff" + [felter.map((f) => celle(f[1])).join(";"), ...r.data.map((x) => felter.map((f) => celle(x[f[0]])).join(";"))].join("\r\n") };
  });

export const systemstatus = createServerFn({ method: "GET" }).handler(async () => {
  const c = await core();
  const m = await c.mig();
  if (!m.adgang || !m.rettigheder.includes("teknik.se")) return { ok: false, fejl: "Du har ikke adgang til systemstatus." };
  return { ok: true, data: await c.tilstand() };
});
