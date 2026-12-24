import { GULD, T, blad, en, glimt, guldaeg, hjerte, rnd, stoev, strimmel } from "./figurer";
import { PENSEL_R, lavFrost } from "./frost";
import { lavGren } from "./grene";
import { lavKant } from "./kant";
import { graesBillede } from "./graes";
import { SNE, snefnug, strimmelBillede } from "./sne";

/**
 * Alt, der falder og funkler, tegnes i ét lærred, som sidder fast på skærmen. Det følger derfor ikke med, når der rulles.
 * Det, der hører til et sted på siden (is, snekanter, grene og guldæg), har sit eget lille lærred i siden, som browseren selv flytter.
 * Højst 60 billeder i sekundet. Går i stå, når fanen er skjult, og bruger færre figurer på langsomme enheder.
 * Lærredet fanger hverken mus, fingre, tastatur eller skærmlæsere: det lytter kun med.
 */
/** areal: så mange kvadratpunkter pr. figur. v: fart i punkter pr. sekund (minus = opad) */
const SLAGS = {
  jul: { areal: 10500, maks: 130, lav: () => SNE.map((s) => ({ ...s, f: s.lav() })) },
  nytaar: { areal: 52000, maks: 26, v: [22, 48], sving: 20, drej: 1.6, vend: true, lav: () => GULD.map(strimmel) },
  valentin: { areal: 46000, maks: 28, v: [-34, -14], sving: 18, drej: .25, tip: .35, lav: () => [["#a83f4b", 6], ["#c96f76", 8], ["#e3aeb0", 5], ["#b8955e", 5], ["#c96f76", 4]].map(([f, r]) => hjerte(r, f)) },
  paaske: { areal: 40000, maks: 32, v: [18, 40], sving: 24, drej: .8, vend: true, lav: () => [...["#f2cf57", "#f7e29a", "#fffaf0", "#b9cf95", "#f3d9c8"].map((f, i) => blad(6 + (i % 3), f))] },
};
const LUFT = 200; // så langt over og under skærmen findes der også figurer, så de er der, når man ruller
const MAENGDE = [1, .6, .35, .2]; // figurer på hvert trin, når enheden ikke kan følge med
const ROLEX = ".rx, .rolex-banner, .rx-pos, [data-rolex-section], .cx";
const HJORNER = [[".ed-welcome", "v"], [".ed-welcome", "hn"], [".ht", "h"], [".hp-jw", "v"], [".hp-jw", "hn"], [".hp-stories", "h"], [".section--sand", "vn"], [".section--sand", "hn"]];
const AEG_X = { forside: .31, "om-os": .67, ure: .52 };

/** v: { type, e (effekter til/fra), en, rolig, side: "forside" | "om-os" | "ure" | null, paaAeg } */
export function start(laerred, v) {
  const S = SLAGS[v.type];
  if (!S) return { side() {}, midnat() {}, slut() {} };
  const jul = v.type === "jul", e = v.e, figurer = v.rolig ? [] : S.lav(), svag = navigator.connection?.saveData || (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4;
  let trin = svag ? 1 : 0, side = v.side, B = 0, vh = 0, sy = 0, H = 0, p = 1, fliser = [], rulTid = -1e9, antal = 0, raf = 0, sidst = 0, billede = 0, soeg = 0, tider = [], doed = false;
  let dele = [], korn = [], ild = [], stoevet = [], ring = null, naeste = .8, vind = rnd(0, 60), sidsteTryk = -1e9;
  const grenene = new Map(), siden = laerred.parentElement; let aegget = null, aeg = null, fundet = 0;
  const kanter = new Map(); let frost = null;
  const F = {}; const fig = (n, f) => (F[n] ??= f());

  // ---- størrelse og plads
  const maal = () => {
    const b = document.documentElement.clientWidth, h = window.innerHeight; if (!b || !h) return;
    if (b === B && h === vh) return; const nyB = b !== B; B = b; vh = h;
    if (v.rolig) return; sy = window.scrollY; H = 4 * Math.ceil(vh / 8);
    // Bløde fnug behøver ikke fuld opløsning. Det holder lærrederne lette
    p = jul ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    fliser.forEach((f) => f.c.remove()); fliser = Array.from({ length: Math.ceil((vh + LUFT * 2) / H) + 1 }, () => { const c = document.createElement("canvas"); c.width = Math.round(B * p); c.height = Math.round(H * p); c.style.cssText = `width:${B}px;height:${H}px;display:none`; laerred.append(c); return { c, x: c.getContext("2d"), nr: -1 }; });
    if (nyB) dele = []; fyld();
  };
  /**
   * Alt, der falder, hører til et sted på siden. Det tegnes på nogle få lærreder, som ligger i selve siden, så browseren ruller dem væk sammen med resten.
   * Et lærred får først en ny plads, når det er langt uden for skærmen. Derfor hverken følger eller hopper noget, når man ruller.
   */
  const laegFliser = () => {
    const a = Math.max(0, Math.floor((sy - LUFT) / H)), b = Math.floor((sy + vh + LUFT) / H), har = new Set(), fri = [];
    for (const f of fliser) if (f.nr >= a && f.nr <= b) har.add(f.nr); else fri.push(f);
    for (let i = a; i <= b; i++) if (!har.has(i)) { const f = fri.pop(); if (!f) break; f.nr = i; f.c.style.top = `${i * H}px`; f.c.style.display = "block"; }
    for (const f of fri) if (f.nr >= 0) { f.nr = -1; f.c.style.display = "none"; }
  };
  /** Nye figurer kommer til med det samme. Er der for mange, forsvinder de først, når de er faldet ud af billedet */
  const fyld = () => { if (v.rolig) return; antal = Math.max(6, Math.round(Math.max(12, Math.min(S.maks, (B * vh) / S.areal)) * MAENGDE[trin] * (1 + (LUFT * 2) / vh))); while (dele.length < antal) dele.push(ny()); };
  const etSted = () => sy - LUFT + rnd(0, vh + LUFT * 2);
  const ny = () => {
    if (jul) { const u = Math.random(), s = figurer[u < figurer[0].andel ? 0 : u < 1 - figurer[2].andel ? 1 : 2]; return { sne: s, f: en(s.f), v: rnd(...s.v), a: rnd(...s.a), x: rnd(-40, B + 40), y: etSted(), fase: rnd(0, T), takt: rnd(.7, 1.6), let: rnd(.75, 1.25) }; }
    return andet();
  };
  const andet = () => { const d = rnd(.55, 1), f = rnd(...S.v) * d; return { f: en(figurer), d, v: f, x: rnd(-10, B + 10), y: etSted(), fase: rnd(0, T), takt: rnd(.4, 1.1), r: S.tip ? rnd(-S.tip, S.tip) : rnd(0, T), dr: rnd(-S.drej, S.drej) }; };

  // ---- snekanter og is. Rolex, logoer og mærkernes kampagnebilleder er aldrig med
  const findJul = () => {
    const hjem = side === "forside", l = new Map(), tag = (n, valg) => { if (n && !n.closest(ROLEX)) l.set(n, valg); }, rude = document.querySelector("main .fx__media");
    if (e.lag) { if (hjem) { document.querySelectorAll("main .hp-jw__tile").forEach((n) => tag(n, { hoejde: 7 })); tag(rude, { hoejde: 7, inde: true }); } }
    kanter.forEach((G, n) => { if (!l.has(n)) { G.slut(); kanter.delete(n); } }); l.forEach((valg, n) => { if (!kanter.has(n)) kanter.set(n, lavKant(n, { ...valg, rolig: v.rolig })); });
    const is = hjem && e.frost ? rude : null; if (is !== (frost?.vaert ?? null)) { frost?.slut(); frost = is ? lavFrost(is, { tekst: v.en ? "Wipe the frost off the glass" : "Tør frosten af glasset", knap: v.en ? "Remove the frost" : "Fjern frosten", rolig: v.rolig }) : null; }
    if (e.lys) { const lo = document.querySelector(".site-header .logo"), im = lo?.querySelector(".logo__img"); if (im && !lo.style.getPropertyValue("--ht-x")) lo.style.setProperty("--ht-x", `${im.offsetLeft + im.offsetWidth / 2}px`); }
  };
  // ---- grene og æg. Rolex er aldrig med
  const find = () => {
    if (jul) { findJul(); return; } if (v.type !== "paaske") return;
    const g = new Map(); if (e.grene && side === "forside") for (const [s, h] of HJORNER) { const n = document.querySelector(`main ${s}`), k = s + h; if (n && !n.closest(ROLEX)) g.set(k, grenene.get(k)?.el === n ? grenene.get(k) : lavGren(n, h, Math.min(230, B * .3), siden)); }
    grenene.forEach((G, k) => { if (g.get(k) !== G) G.slut(); }); grenene.clear(); g.forEach((G, k) => { grenene.set(k, G); G.plads(); G.maal(vh, v.rolig); });
    aegget = e.aeg && AEG_X[side] ? document.querySelector(".site-footer") : null;
    if (!aegget) { aeg?.remove(); aeg = null; return; }
    if (!aeg) { const f = guldaeg(10); aeg = f.c; aeg.className = "ht-aeg"; aeg.setAttribute("aria-hidden", "true"); aeg.style.width = `${f.b}px`; aeg.style.height = `${f.h}px`; aeg.dataset.b = f.b; aeg.dataset.h = f.h; siden.append(aeg); }
    const f = siden.getBoundingClientRect(), [a, b] = aegSted(); aeg.style.left = `${Math.round(a - f.left - aeg.dataset.b / 2)}px`; aeg.style.top = `${Math.round(b - f.top - aeg.dataset.h / 2)}px`;
  };
  const aegSted = () => { const r = aegget.getBoundingClientRect(); return [r.width * AEG_X[side] + r.left, r.top - 9]; };

  // ---- mus og fingre. Kun lyttere, der aldrig stopper klik eller rulning
  let px = null, py = 0, pt = 0;
  const flyt = (ax, ay, touch) => {
    const nu = performance.now(), oy = window.scrollY; if (px === null || nu - pt > 250) { px = ax; py = ay; pt = nu; return; }
    const dx = ax - px, dy = ay - py, l = Math.hypot(dx, dy), fart = l / Math.max(1, nu - pt);
    if (jul && !v.rolig && l) {
      if (frost?.synlig && frost.toer(px, py, ax, ay) && l > 2 && !touch && korn.length < 60) for (const s of [-1, 1]) korn.push({ f: fig("glimt", () => glimt(6)), x: ax + (-dy / l) * PENSEL_R * s + rnd(-6, 6), y: oy + ay + (dx / l) * PENSEL_R * s + rnd(-6, 6), vx: 0, vy: 6, g: 0, t: 0, l: rnd(.35, .7), blink: true });
      // På touch fejes kun ved langsom bevægelse, så almindelig rulning lader sneen ligge
      if (e.fej && e.lag && (!touch || fart < .45)) kanter.forEach((G) => { if (G.synlig) G.fej(px, py, ax, ay, touch ? 16 : 11).forEach(([a, b], i) => { if (i % 2 === 0 && korn.length < 110) korn.push({ f: en(fig("korn", () => [1, 1.4, 1.9, 2.4].map((k) => snefnug(k, 0)))), x: a, y: oy + b, vx: Math.sign(dx || rnd(-1, 1)) * rnd(20, 40 + Math.min(110, fart * 90)), vy: rnd(-46, -8), g: 210, t: 0, l: rnd(.9, 1.7) }); }); });
    }
    if (v.type === "nytaar" && e.guldstoev && side === "forside" && !v.rolig && l > 3 && stoevet.length < 10) stoevet.push({ f: en(fig("stoev", () => ["#d6b46a", "#b8955e", "#e8d3a0"].map((f) => stoev(3.4, f)))), x: ax + rnd(-5, 5), y: oy + ay + rnd(-3, 8), vx: dx * .4, t: 0 });
    if (!v.rolig) for (const G of grenene.values()) if (G.synlig) G.roer(ax, ay, dx);
    if (aegget) { const [a, b] = aegSted(); document.documentElement.classList.toggle("ht-peg", Math.hypot(ax - a, ay - b) < 20); }
    px = ax; py = ay; pt = nu;
  };
  const mus = (ev) => { if (ev.pointerType !== "touch") flyt(ev.clientX, ev.clientY, false); };
  const finger = (ev) => { const t = ev.touches[0]; if (t) flyt(t.clientX, t.clientY, true); };
  const ned = () => { px = null; };
  const klik = (ev) => {
    const m = ev.target.closest?.(".nytaar__tryk");
    if (m && e.fyrvaerkeri && !v.rolig && performance.now() - sidsteTryk > 5000) { sidsteTryk = performance.now(); const r = m.getBoundingClientRect(), a = r.left + r.width / 2, b = r.top + window.scrollY; [-.26, 0, .26].forEach((k, i) => raket(a + r.width * k, b, b - rnd(90, 150) - (i === 1 ? 50 : 0), i * .22)); }
    if (aegget && !ev.target.closest?.("a, button, input, select, textarea, label")) { const [a, b] = aegSted(); if (Math.hypot(ev.clientX - a, ev.clientY - b) < 24) { fundet = 1; v.paaAeg?.(side); if (v.rolig) stille(); } }
  };

  // ---- fyrværkeri
  // Gnisterne spredes som en kugle set fra siden, bremses af luften, falder og blinker, før de dør ud
  const smaeld = (cx, cy, kraft, n) => { const f = en(GULD.slice(0, 2)); n = Math.round(n * 1.9); for (let i = 0; i < n; i++) { const a = (i / n) * T * 7 + rnd(-.1, .1), z = rnd(-1, 1), k = kraft * Math.sqrt(1 - z * z * .92) * rnd(.9, 1.06); ild.push({ x: cx, y: cy, vx: Math.cos(a) * k, vy: Math.sin(a) * k, t: 0, l: rnd(1.3, 2.5), f: Math.random() < .5 ? f : "#a8751f", blink: Math.random() < .4 }); } };
  const raket = (a, b, til, vent) => ild.push({ raket: true, x: a, y: b, y0: b, til, t: -vent, l: .62, f: "#d6b46a" });
  const midnat = () => {
    const m = document.querySelector(".nytaar__skjold"); if (!m || v.rolig || !e.nedtaelling) return; const r = m.getBoundingClientRect(), a = r.left + r.width / 2, b = r.top + r.height / 2 + window.scrollY;
    ring = { x: a, y: b, t: 0 }; const n = Math.round(220 * Math.max(.4, MAENGDE[trin]));
    for (let i = 0; i < n; i++) { const w = rnd(0, T), k = rnd(40, 330); ild.push({ x: a, y: b, vx: Math.cos(w) * k, vy: Math.sin(w) * k * .8, t: 0, l: rnd(1.8, 3.4), f: en(GULD) }); }
    [.9, 1.5, 2.2].forEach((t, i) => raket(a + (i - 1) * Math.min(220, B * .28), b + 60, b - rnd(70, 130), t));
  };

  // ---- ét billede
  const tegn = (dt) => {
    if (!v.rolig && billede++ % 6 === 0) grenene.forEach((G) => G.maal(vh));
    grenene.forEach((G) => { if (G.synlig || v.rolig) { if (!v.rolig) G.gaa(dt); G.tegn(); } });
    if (v.rolig) return;
    const nyY = window.scrollY; if (nyY !== sy) rulTid = performance.now(); sy = nyY; laegFliser(); flytAlt(dt);
    // Lærrederne uden for skærmen males kun, mens der rulles
    const alle = performance.now() - rulTid < 400;
    for (const f of fliser) if (f.nr >= 0) { const top = f.nr * H; if (alle || (top < sy + vh + 40 && top + H > sy - 40)) mal(f.x, top); }
  };
  const flytAlt = (dt) => {
    if (fundet > 0 && aegget) { const [a, b] = aegSted(); fundet -= dt; if (Math.random() < dt * 14) korn.push({ f: fig("guldglimt", () => glimt(5, "#d6b46a")), x: a + rnd(-18, 18), y: sy + b + rnd(-20, 10), vx: 0, vy: -10, g: 0, t: 0, l: .7, blink: true }); }
    // Vinden skifter langsomt og kommer i små stød. Fnug tæt på øjet flytter sig mest
    vind += dt; const blaes = 9 * Math.sin(vind * .21) + 7 * Math.sin(vind * .53 + 1.3) + 16 * Math.max(0, Math.sin(vind * .13 + .6)) ** 6, loft = sy - LUFT, spaend = vh + LUFT * 2;
    let faerre = dele.length - antal; // er der for mange, forsvinder de, når de er langt uden for skærmen
    dele = dele.filter((d) => {
      d.fase += dt * d.takt;
      if (jul) { d.y += d.v * (1 + .16 * Math.sin(d.fase * 1.3)) * dt; d.x += (blaes * d.let * (d.v / 48) + Math.cos(d.fase) * d.sne.sving) * dt; if (d.x < -44) d.x += B + 88; else if (d.x > B + 44) d.x -= B + 88; }
      else { d.y += d.v * dt; d.r += S.tip ? 0 : d.dr * dt; }
      if (d.y >= loft && d.y <= loft + spaend) return true; if (faerre > 0) { faerre--; return false; }
      d.y = loft + ((((d.y - loft) % spaend) + spaend) % spaend); d.x = rnd(-20, B + 20); return true;
    });
    korn = korn.filter((k) => (k.t += dt) < k.l); for (const k of korn) { k.vy += k.g * dt; k.vx *= 1 - dt * 1.2; k.x += k.vx * dt; k.y += k.vy * dt; }
    stoevet = stoevet.filter((k) => (k.t += dt) < .5); for (const k of stoevet) { k.y += 26 * dt; k.x += k.vx * dt; }
    if (v.type !== "nytaar") return;
    if (e.fyrvaerkeri && (naeste -= dt) < 0) { smaeld(rnd(B * .1, B * .9), sy + rnd(vh * .2, vh * .6), rnd(150, 230) * Math.min(1, .55 + vh / 1400), Math.round(44 * Math.max(.5, MAENGDE[trin]))); naeste = rnd(1.6, 3.2) / Math.max(.5, MAENGDE[trin]); }
    if (ring && (ring.t += dt) >= 1.8) ring = null; const nye = [];
    ild = ild.filter((g) => { g.t += dt; if (g.raket && g.t >= g.l) nye.push(g); return g.t < g.l; }); nye.forEach((g) => smaeld(g.x, g.til, rnd(110, 160), 34));
    for (const g of ild) { if (g.t < 0) continue; if (g.raket) { g.y = g.y0 + (g.til - g.y0) * (1 - (1 - g.t / g.l) ** 2); continue; } const br = Math.exp(-1.7 * dt), u = g.t / g.l; g.vx *= br; g.vy = g.vy * br + 44 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.a = Math.max(0, Math.min(1, 1.6 * (1 - u))) * (g.blink && u > .55 ? (Math.random() < .5 ? .25 : 1) : 1); }
  };
  /** Maler det, der er på ét lærred. top: lærredets plads på siden */
  const mal = (x, top) => {
    x.setTransform(p, 0, 0, p, 0, 0); x.clearRect(0, 0, B, H); const paa = (y, r) => y + r > top && y - r < top + H;
    for (const d of dele) {
      if (!paa(d.y, d.f.h)) continue; if (jul) { x.globalAlpha = d.a; x.drawImage(d.f.c, d.x - d.f.b / 2, d.y - top - d.f.h / 2, d.f.b, d.f.h); continue; }
      const dx = d.x + Math.sin(d.fase) * S.sving * d.d, c = S.vend ? Math.cos(d.fase * 1.7) * .75 + .25 : 1, cs = Math.cos(d.r), sn = Math.sin(d.r); x.globalAlpha = .55 + d.d * .45; x.setTransform(p * cs * c, p * sn * c, -p * sn, p * cs, p * dx, p * (d.y - top)); x.drawImage(d.f.c, -d.f.b / 2, -d.f.h / 2, d.f.b, d.f.h);
    }
    x.setTransform(p, 0, 0, p, 0, -top * p);
    for (const k of korn) if (paa(k.y, k.f.h)) { const u = k.t / k.l, s = k.blink ? Math.sin(u * Math.PI) : 1; x.globalAlpha = k.blink ? s : Math.min(1, 2 * (1 - u)); x.drawImage(k.f.c, k.x - (k.f.b / 2) * s, k.y - (k.f.h / 2) * s, k.f.b * s, k.f.h * s); }
    for (const k of stoevet) if (paa(k.y, k.f.h)) { x.globalAlpha = .7 * (1 - k.t / .5); x.drawImage(k.f.c, k.x - k.f.b / 2, k.y - k.f.h / 2, k.f.b, k.f.h); }
    if (ring) { const u = ring.t / 1.8, r = 40 + (1 - (1 - u) ** 3) * Math.min(420, B * .5); if (paa(ring.y, r)) { const g = x.createRadialGradient(ring.x, ring.y, 0, ring.x, ring.y, r); g.addColorStop(0, "rgba(224, 184, 96, .5)"); g.addColorStop(.45, "rgba(224, 184, 96, .22)"); g.addColorStop(1, "rgba(224, 184, 96, 0)"); x.globalAlpha = (1 - u) ** 1.4; x.fillStyle = g; x.fillRect(ring.x - r, ring.y - r, r * 2, r * 2); } }
    x.lineCap = "round"; x.lineWidth = 2;
    for (const g of ild) {
      if (g.t < 0 || !paa(g.y, 60)) continue; x.strokeStyle = g.f;
      if (g.raket) { x.lineWidth = 2; x.globalAlpha = .9; x.beginPath(); x.moveTo(g.x, g.y); x.lineTo(g.x, g.y + 16 * (1 - g.t / g.l) + 3); x.stroke(); continue; }
      // Halen er tynd og svag, hovedet lille og lyst
      const u = g.t / g.l; x.globalAlpha = g.a * .4; x.lineWidth = 1; x.beginPath(); x.moveTo(g.x, g.y); x.lineTo(g.x - g.vx * .16, g.y - g.vy * .16); x.stroke(); x.globalAlpha = g.a; x.lineWidth = 1.9 - u; x.beginPath(); x.moveTo(g.x, g.y); x.lineTo(g.x - g.vx * .035 - .3, g.y - g.vy * .035 - .3); x.stroke();
    }
    x.globalAlpha = 1;
  };
  const loekke = (nu) => {
    raf = requestAnimationFrame(loekke); if (nu - sidst < (trin > 2 ? 30 : 15)) return; // højst 60 billeder, og 30 på meget langsomme enheder
    const gik = nu - (sidst || nu), dt = Math.min(.05, gik / 1000); sidst = nu;
    if (nu - soeg > 1000) { soeg = nu; maal(); find(); }
    tegn(dt);
    // Kan enheden ikke følge med, sættes mængden et trin ned
    if (gik > 0 && gik < 400) tider.push(gik); if (tider.length >= 60) { const snit = tider.reduce((a, b) => a + b) / tider.length; tider = []; if (snit > 24 && trin < 3) { trin++; fyld(); laerred.dataset.trin = trin; } }
  };
  // Varmt lys bag skjoldet ved meget langsom rulning: 10-220 punkter det seneste sekund. Her sættes kun en klasse, resten er CSS
  let stier = [], slukker = 0; const lys = (til) => document.documentElement.classList.toggle("ht-lys", til);
  const rul = () => { const nu = performance.now(); stier.push([nu, window.scrollY]); while (nu - stier[0][0] > 1000) stier.shift(); let vej = 0; for (let i = 1; i < stier.length; i++) vej += Math.abs(stier[i][1] - stier[i - 1][1]); lys(vej > 10 && vej < 220 && stier.length > 3); clearTimeout(slukker); slukker = setTimeout(() => lys(false), 900); };
  // Mindre bevægelse: ét stille billede, der kun tegnes igen, når siden ændrer sig
  let venter = 0; const stille = () => { cancelAnimationFrame(venter); venter = requestAnimationFrame(() => { maal(); find(); if (B) tegn(0); }); };
  const synlig = () => { cancelAnimationFrame(raf); sidst = 0; tider = []; if (!document.hidden && !doed) raf = requestAnimationFrame(loekke); };
  const P = { passive: true }, lyt = [[window, "pointermove", mus, P], ...(jul ? [[window, "touchmove", finger, P], [window, "touchstart", ned, P]] : []), ...(jul && e.lys && !v.rolig ? [[window, "scroll", rul, P]] : []), [document, "click", klik]]; lyt.forEach(([a, b, c, d]) => a.addEventListener(b, c, d));
  // Sneen på sidefoden er et billede af den samme sne (styles/hoejtid.css). Det, der bliver på skærmen, når man ruller, har ingen sne
  const rod = document.documentElement.style, senere = window.requestIdleCallback ?? ((f) => setTimeout(f, 200));
  if (jul && e.lag) senere(() => { if (!doed) rod.setProperty("--ht-fod", strimmelBillede(900, 22, { ender: false })); });
  if (v.type === "paaske") document.documentElement.style.setProperty("--ht-graes", graesBillede());
  laerred.dataset.trin = trin; const o = new ResizeObserver(() => { soeg = 0; if (v.rolig) stille(); }); o.observe(document.body);
  if (v.rolig) { window.addEventListener("resize", stille, P); stille(); document.fonts?.ready.then(stille); } else { document.addEventListener("visibilitychange", synlig); synlig(); }
  return {
    side(s) { side = s; soeg = 0; if (v.rolig) stille(); }, midnat,
    slut() { doed = true; cancelAnimationFrame(raf); cancelAnimationFrame(venter); o.disconnect(); lyt.forEach(([a, b, c]) => a.removeEventListener(b, c)); window.removeEventListener("resize", stille); document.removeEventListener("visibilitychange", synlig); document.documentElement.classList.remove("ht-peg"); grenene.forEach((G) => G.slut()); kanter.forEach((G) => G.slut()); frost?.slut(); clearTimeout(slukker); lys(false); rod.removeProperty("--ht-fod"); fliser.forEach((f) => f.c.remove()); aeg?.remove(); },
  };
}
