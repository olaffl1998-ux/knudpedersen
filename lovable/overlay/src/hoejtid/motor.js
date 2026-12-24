import { GULD, T, blad, en, glimt, guldaeg, hjerte, rnd, stoev, strimmel } from "./figurer";
import { PENSEL_R, lavFrost } from "./frost";
import { lavGren } from "./grene";
import { lavLag } from "./lag";
import { graesBillede } from "./graes";
import { SNE, snefnug, strimmelBillede } from "./sne";

/**
 * Alle højtidseffekter i ét lærred. Lærredet ligger i selve siden og følger med, når der rulles, så sne og frost sidder fast på det, de ligger på.
 * Højst 60 billeder i sekundet. Går i stå, når fanen er skjult, og bruger færre figurer på langsomme enheder.
 * Lærredet fanger hverken mus, fingre, tastatur eller skærmlæsere: det lytter kun med.
 */
/** areal: så mange kvadratpunkter pr. figur. v: fart i punkter pr. sekund (minus = opad) */
const SLAGS = {
  jul: { areal: 7600, maks: 190, lav: () => SNE.map((s) => ({ ...s, f: s.lav() })) },
  nytaar: { areal: 52000, maks: 26, v: [22, 48], sving: 20, drej: 1.6, vend: true, lav: () => GULD.map(strimmel) },
  valentin: { areal: 46000, maks: 28, v: [-34, -14], sving: 18, drej: .25, tip: .35, lav: () => [["#a83f4b", 6], ["#c96f76", 8], ["#e3aeb0", 5], ["#b8955e", 5], ["#c96f76", 4]].map(([f, r]) => hjerte(r, f)) },
  paaske: { areal: 40000, maks: 32, v: [18, 40], sving: 24, drej: .8, vend: true, lav: () => [...["#f2cf57", "#f7e29a", "#fffaf0", "#b9cf95", "#f3d9c8"].map((f, i) => blad(6 + (i % 3), f))] },
};
const MAENGDE = [1, .6, .35, .2]; // figurer på hvert trin, når enheden ikke kan følge med
const ROLEX = ".rx, .rolex-banner, .rx-pos, [data-rolex-section], .cx";
const HJORNER = [[".ed-welcome", "v"], [".ed-welcome", "hn"], [".ht", "h"], [".hp-jw", "v"], [".hp-jw", "hn"], [".hp-stories", "h"], [".section--sand", "vn"], [".section--sand", "hn"]];
const AEG_X = { forside: .31, "om-os": .67, ure: .52 };

/** v: { type, e (effekter til/fra), en, rolig, side: "forside" | "om-os" | "ure" | null, paaAeg } */
export function start(laerred, v) {
  const S = SLAGS[v.type], x = laerred.getContext("2d");
  if (!S || !x) return { side() {}, midnat() {}, slut() {} };
  const jul = v.type === "jul", e = v.e, figurer = v.rolig ? [] : S.lav(), svag = navigator.connection?.saveData || (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4;
  let trin = svag ? 1 : 0, side = v.side, B = 0, vh = 0, CH = 0, top = -1, sy = 0, raf = 0, sidst = 0, billede = 0, soeg = 0, tider = [], doed = false;
  let dele = [], korn = [], ild = [], stoevet = [], ring = null, naeste = .8, vind = rnd(0, 60), sidsteTryk = -1e9, stier = [], lys = 0, lysSat = 0;
  const lagene = new Map(), grenene = new Map(); let frost = null, aegget = null, fundet = 0;
  const F = {}; const fig = (n, f) => (F[n] ??= f());

  // ---- størrelse og plads
  const maal = () => {
    const b = document.documentElement.clientWidth, h = window.innerHeight; if (!b || !h) return;
    vh = h; const ny = Math.min(Math.round(h * 1.36 + 80), Math.max(h, document.body.offsetHeight));
    if (b === B && Math.abs(ny - CH) < 140) return;
    B = b; CH = ny; const p = trin ? 1 : Math.min(window.devicePixelRatio || 1, b < 800 ? 2 : 1.5);
    laerred.width = Math.round(B * p); laerred.height = Math.round(CH * p); laerred.style.width = `${B}px`; laerred.style.height = `${CH}px`; laerred.dataset.p = p; top = -1; fyld(true);
  };
  const fyld = (alle) => {
    if (v.rolig) return; const n = Math.max(6, Math.round(Math.max(12, Math.min(S.maks, (B * vh) / S.areal)) * MAENGDE[trin]));
    if (dele.length > n) dele.length = n; while (dele.length < n) dele.push(ny(alle));
  };
  const ny = (alle) => {
    if (jul) { const u = Math.random(), s = figurer[u < figurer[0].andel ? 0 : u < 1 - figurer[2].andel ? 1 : 2]; return { sne: s, f: en(s.f), v: rnd(...s.v), a: rnd(...s.a), x: rnd(-40, B + 40), y: alle ? rnd(0, vh) : -24, fase: rnd(0, T), takt: rnd(.7, 1.6), let: rnd(.75, 1.25) }; }
    return andet(alle);
  };
  const andet = (alle) => { const d = rnd(.55, 1), f = rnd(...S.v) * d; return { f: en(figurer), d, v: f, x: rnd(-10, B + 10), y: alle ? rnd(0, vh) : f > 0 ? -20 : vh + 20, fase: rnd(0, T), takt: rnd(.4, 1.1), r: S.tip ? rnd(-S.tip, S.tip) : rnd(0, T), dr: rnd(-S.drej, S.drej) }; };

  // Hvid sne på hvide bogstaver gør dem svære at læse, så lyse overskrifter er uden
  const lyst = (el) => { const [r, g, b] = getComputedStyle(el).color.match(/[\d.]+/g).map(Number); return r + g + b > 420; };
  // ---- find de kanter, ruder og hjørner, effekterne må bruge. Rolex, logoer og mærkernes kampagnebilleder er aldrig med
  const find = () => {
    const l = new Map(), hjem = side === "forside", tag = (el, valg) => { if (el && !el.closest(ROLEX)) l.set(el, lagene.get(el) ?? lavLag(el, valg)); };
    if (jul && e.lag) {
      tag(document.querySelector(".site-header"), { maks: 5.5 });
      if (hjem) {
        document.querySelectorAll("main .hp-jw__img").forEach((n) => tag(n, { maks: 7 })); tag(document.querySelector("main .fx__media"), { maks: 7, inde: 7 });
        document.querySelectorAll("main h1, main h2").forEach((n) => { if (!/rolex/i.test(n.textContent) && parseFloat(getComputedStyle(n).fontSize) >= 25 && !lyst(n)) tag(n, { maks: 4.5, tekst: true }); });
      }
    }
    lagene.clear(); l.forEach((a, b) => lagene.set(b, a));
    const rude = jul && e.frost && hjem ? document.querySelector("main .fx__media") : null;
    if (rude !== frost?.el) frost = rude ? lavFrost(rude, v.rolig ? "" : v.en ? "Wipe the frost off the glass" : "Tør frosten af glasset") : null;
    const g = new Map();
    if (v.type === "paaske" && e.grene && hjem) for (const [s, h] of HJORNER) document.querySelectorAll(`main ${s}`).forEach((n, i) => { if (!i && !n.closest(ROLEX)) { const k = s + h; g.set(k, grenene.get(k)?.el === n ? grenene.get(k) : lavGren(n, h, Math.min(230, B * .3))); } });
    grenene.clear(); g.forEach((a, b) => grenene.set(b, a));
    aegget = v.type === "paaske" && e.aeg && AEG_X[side] ? document.querySelector(".site-footer") : null;
    if (jul && e.lys) { const lo = document.querySelector(".site-header .logo"), im = lo?.querySelector(".logo__img"); if (im) lo.style.setProperty("--ht-x", `${im.offsetLeft + im.offsetWidth / 2}px`); }
  };
  const aegSted = () => { const r = aegget.getBoundingClientRect(); return [r.width * AEG_X[side] + r.left, r.top - 9]; };

  // ---- mus og fingre. Kun lyttere, der aldrig stopper klik eller rulning
  let px = null, py = 0, pt = 0;
  const flyt = (cx, cy, touch) => {
    const nu = performance.now(), ax = cx + window.scrollX, ay = cy + window.scrollY;
    if (px === null || nu - pt > 250) { px = ax; py = ay; pt = nu; if (!touch) return; }
    const dx = ax - px, dy = ay - py, l = Math.hypot(dx, dy), fart = l / Math.max(1, nu - pt);
    if (jul && !v.rolig) {
      if (frost?.synlig && frost.toer(px, py, ax, ay) && l > 2) for (const s of [-1, 1]) if (korn.length < 90 * MAENGDE[trin]) korn.push({ f: fig("glimt", () => glimt(6)), x: ax + (-dy / l) * PENSEL_R * s + rnd(-6, 6), y: ay + (dx / l) * PENSEL_R * s + rnd(-6, 6), vx: 0, vy: 6, g: 0, t: 0, l: rnd(.35, .7), blink: true });
      // På touch fejes kun ved langsom bevægelse, så almindelig rulning lader sneen ligge
      if (e.fej && e.lag && (!touch || fart < .45)) {
        const n = Math.max(1, Math.ceil(l / 8));
        for (const L of lagene.values()) if (L.synlig && L.fast) for (let i = 1; i <= n; i++) { const ud = L.fej(px + (dx * i) / n, py + (dy * i) / n, touch ? 16 : 11); ud.forEach(([a, b], k) => { if (k % 3 === 0 && korn.length < 140 * MAENGDE[trin]) korn.push({ f: en(fig("korn", () => [1, 1.4, 1.9, 2.4].map((r) => snefnug(r, 0)))), x: a, y: b, vx: Math.sign(dx || rnd(-1, 1)) * rnd(20, 40 + Math.min(110, fart * 90)), vy: rnd(-46, -8), g: 210, t: 0, l: rnd(.9, 1.7) }); }); }
      }
    }
    if (v.type === "nytaar" && e.guldstoev && side === "forside" && !touch && !v.rolig && l > 3 && stoevet.length < 10) stoevet.push({ f: en(fig("stoev", () => ["#d6b46a", "#b8955e", "#e8d3a0"].map((f) => stoev(3.4, f)))), x: ax + rnd(-5, 5), y: ay + rnd(-3, 8), vx: dx * .4, t: 0 });
    if (!v.rolig) for (const G of grenene.values()) if (G.synlig && !touch) G.roer(ax, ay, dx);
    if (aegget && !touch) { const [a, b] = aegSted(); document.documentElement.classList.toggle("ht-peg", Math.hypot(cx - a, cy - b) < 20); }
    px = ax; py = ay; pt = nu;
  };
  const mus = (ev) => { if (ev.pointerType !== "touch") flyt(ev.clientX, ev.clientY, false); };
  const finger = (ev) => { const t = ev.touches[0]; if (t) flyt(t.clientX, t.clientY, true); };
  const ned = () => { px = null; };
  const klik = (ev) => {
    const m = ev.target.closest?.(".nytaar__tryk");
    if (m && e.fyrvaerkeri && !v.rolig && performance.now() - sidsteTryk > 5000) { sidsteTryk = performance.now(); const r = m.getBoundingClientRect(), a = r.left + r.width / 2 + window.scrollX, b = r.top + window.scrollY; [-.26, 0, .26].forEach((k, i) => raket(a + r.width * k, b, b - rnd(90, 150) - (i === 1 ? 50 : 0), i * .22)); }
    if (aegget && !ev.target.closest?.("a, button, input, select, textarea, label")) { const [a, b] = aegSted(); if (Math.hypot(ev.clientX - a, ev.clientY - b) < 24) { fundet = 1; v.paaAeg?.(side); if (v.rolig) stille(); } }
  };

  // ---- fyrværkeri
  // Gnisterne spredes som en kugle set fra siden, bremses af luften, falder og blinker, før de dør ud
  const smaeld = (cx, cy, kraft, n) => { const f = en(GULD.slice(0, 2)); n = Math.round(n * 1.9); for (let i = 0; i < n; i++) { const a = (i / n) * T * 7 + rnd(-.1, .1), z = rnd(-1, 1), k = kraft * Math.sqrt(1 - z * z * .92) * rnd(.9, 1.06); ild.push({ x: cx, y: cy, vx: Math.cos(a) * k, vy: Math.sin(a) * k, t: 0, l: rnd(1.3, 2.5), f: Math.random() < .5 ? f : "#a8751f", blink: Math.random() < .4 }); } };
  const raket = (a, b, til, vent) => ild.push({ raket: true, x: a, y: b, y0: b, til, t: -vent, l: .62, f: "#d6b46a" });
  const midnat = () => {
    const m = document.querySelector(".nytaar__skjold"); if (!m || v.rolig || !e.nedtaelling) return; const r = m.getBoundingClientRect(), a = r.left + r.width / 2 + window.scrollX, b = r.top + r.height / 2 + window.scrollY;
    ring = { x: a, y: b, t: 0 }; const n = Math.round(220 * Math.max(.4, MAENGDE[trin]));
    for (let i = 0; i < n; i++) { const w = rnd(0, T), k = rnd(40, 330); ild.push({ x: a, y: b, vx: Math.cos(w) * k, vy: Math.sin(w) * k * .8, t: 0, l: rnd(1.8, 3.4), f: en(GULD) }); }
    [.9, 1.5, 2.2].forEach((t, i) => raket(a + (i - 1) * Math.min(220, B * .28), b + 60, b - rnd(70, 130), t));
  };

  // ---- ét billede
  const tegn = (dt) => {
    sy = window.scrollY; const vil = Math.max(0, Math.min(Math.round(sy - (CH - vh) / 2), Math.max(0, document.body.offsetHeight - CH)));
    const flyttet = vil !== top; if (flyttet) { top = vil; laerred.style.transform = `translate3d(0, ${top}px, 0)`; }
    const p = +laerred.dataset.p, sx = window.scrollX; x.setTransform(p, 0, 0, p, 0, 0); x.clearRect(0, 0, B, CH); x.translate(0, -top);
    if (flyttet || billede % 6 === 0) {
      lagene.forEach((L) => { L.maal(sx, sy, vh, v.rolig); L.fast = !L.el.matches(".site-header") || L.top > 7; });
      frost?.maal(sx, sy, vh, v.rolig); grenene.forEach((G) => G.maal(sx, sy, vh, v.rolig));
    }
    billede++;
    grenene.forEach((G) => { if (G.synlig) { if (!v.rolig) G.gaa(dt); G.tegn(x); } });
    if (frost) { if (!v.rolig) frost.gaa(dt); if (frost.synlig && !frost.slut) { frost.tegn(x); if (!v.rolig && Math.random() < dt * 5) { const k = rnd(0, 2 * (frost.b + frost.h)), [a, b] = k < frost.b ? [k, rnd(4, 30)] : k < frost.b * 2 ? [k - frost.b, frost.h - rnd(4, 30)] : k < frost.b * 2 + frost.h ? [rnd(4, 30), k - frost.b * 2] : [frost.b - rnd(4, 30), k - frost.b * 2 - frost.h]; korn.push({ f: fig("glimt", () => glimt(6)), x: frost.x + a, y: frost.y + b, vx: 0, vy: 0, g: 0, t: 0, l: rnd(.5, 1), blink: true }); } } }
    lagene.forEach((L) => { if (L.synlig && L.fast) { if (!v.rolig) L.gro(dt); L.tegn(x); } });
    if (aegget) { const [a, b] = aegSted(); if (b > -30 && b < vh + 30) { const f = fig("aeg", () => guldaeg(10)); x.drawImage(f.c, a + sx - f.b / 2, b + sy - f.h / 2, f.b, f.h); if (fundet > 0 && !v.rolig) { fundet -= dt; if (Math.random() < dt * 14) korn.push({ f: fig("guldglimt", () => glimt(5, "#d6b46a")), x: a + sx + rnd(-18, 18), y: b + sy + rnd(-20, 10), vx: 0, vy: -10, g: 0, t: 0, l: .7, blink: true }); } } }
    if (v.rolig) return;
    // Vinden skifter langsomt og kommer i små stød. Fnug tæt på øjet flytter sig mest
    vind += dt; const blaes = 9 * Math.sin(vind * .21) + 7 * Math.sin(vind * .53 + 1.3) + 16 * Math.max(0, Math.sin(vind * .13 + .6)) ** 6;
    if (jul) dele.forEach((d, i) => {
      const s = d.sne, y0 = d.y; d.fase += dt * d.takt; d.y += d.v * (1 + .16 * Math.sin(d.fase * 1.3)) * dt; d.x += (blaes * d.let * (d.v / 48) + Math.cos(d.fase) * s.sving) * dt;
      if (d.x < -44) d.x += B + 88; else if (d.x > B + 44) d.x -= B + 88; let vaek = d.y > vh + 24;
      if (!vaek && s.land && e.lag) for (const L of lagene.values()) if (L.synlig && L.fast && d.x > L.x && d.x < L.x + L.b && L.land(d.x, y0 + sy, d.y + sy)) { vaek = true; break; }
      if (vaek) { dele[i] = ny(false); return; } x.globalAlpha = d.a; x.drawImage(d.f.c, d.x - d.f.b / 2, d.y + sy - d.f.h / 2, d.f.b, d.f.h);
    });
    else dele.forEach((d, i) => {
      d.fase += dt * d.takt; d.y += d.v * dt; d.r += S.tip ? 0 : d.dr * dt; const dx = d.x + Math.sin(d.fase) * S.sving * d.d;
      if (d.v > 0 ? d.y > vh + 20 : d.y < -20) { dele[i] = ny(false); return; }
      const c = S.vend ? Math.cos(d.fase * 1.7) * .75 + .25 : 1, cs = Math.cos(d.r), sn = Math.sin(d.r); x.globalAlpha = .55 + d.d * .45; x.setTransform(p * cs * c, p * sn * c, -p * sn, p * cs, p * dx, p * (d.y + sy - top)); x.drawImage(d.f.c, -d.f.b / 2, -d.f.h / 2, d.f.b, d.f.h);
    });
    x.setTransform(p, 0, 0, p, 0, -top * p);
    korn = korn.filter((k) => (k.t += dt) < k.l); for (const k of korn) { k.vy += k.g * dt; k.vx *= 1 - dt * 1.2; k.x += k.vx * dt; k.y += k.vy * dt; const u = k.t / k.l, s = k.blink ? Math.sin(u * Math.PI) : 1; x.globalAlpha = k.blink ? s : Math.min(1, 2 * (1 - u)); x.drawImage(k.f.c, k.x - (k.f.b / 2) * s, k.y - (k.f.h / 2) * s, k.f.b * s, k.f.h * s); }
    stoevet = stoevet.filter((k) => (k.t += dt) < .5); for (const k of stoevet) { k.y += 26 * dt; k.x += k.vx * dt; x.globalAlpha = .7 * (1 - k.t / .5); x.drawImage(k.f.c, k.x - k.f.b / 2, k.y - k.f.h / 2, k.f.b, k.f.h); }
    if (v.type === "nytaar") {
      if (e.fyrvaerkeri && (naeste -= dt) < 0) { smaeld(rnd(B * .1, B * .9), sy + rnd(vh * .2, vh * .6), rnd(150, 230) * Math.min(1, .55 + vh / 1400), Math.round(44 * Math.max(.5, MAENGDE[trin]))); naeste = rnd(1.6, 3.2) / Math.max(.5, MAENGDE[trin]); }
      if (ring && (ring.t += dt) < 1.8) { const u = ring.t / 1.8; const r = 40 + (1 - (1 - u) ** 3) * Math.min(420, B * .5), g = x.createRadialGradient(ring.x, ring.y, 0, ring.x, ring.y, r); g.addColorStop(0, "rgba(224, 184, 96, .5)"); g.addColorStop(.45, "rgba(224, 184, 96, .22)"); g.addColorStop(1, "rgba(224, 184, 96, 0)"); x.globalAlpha = (1 - u) ** 1.4; x.fillStyle = g; x.fillRect(ring.x - r, ring.y - r, r * 2, r * 2); } else ring = null;
      x.lineCap = "round"; x.lineWidth = 2; const nye = [];
      ild = ild.filter((g) => { g.t += dt; if (g.raket && g.t >= g.l) nye.push(g); return g.t < g.l; }); nye.forEach((g) => smaeld(g.x, g.til, rnd(110, 160), 34));
      for (const g of ild) {
        if (g.t < 0) continue; x.strokeStyle = g.f;
        if (g.raket) { const u = 1 - (1 - g.t / g.l) ** 2; g.y = g.y0 + (g.til - g.y0) * u; x.globalAlpha = .9; x.beginPath(); x.moveTo(g.x, g.y); x.lineTo(g.x, g.y + 16 * (1 - g.t / g.l) + 3); x.stroke(); continue; }
        const br = Math.exp(-1.7 * dt), u = g.t / g.l; g.vx *= br; g.vy = g.vy * br + 44 * dt; g.x += g.vx * dt; g.y += g.vy * dt; const a = Math.max(0, Math.min(1, 1.6 * (1 - u))) * (g.blink && u > .55 ? (Math.random() < .5 ? .25 : 1) : 1), hx = g.x - g.vx * .16, hy = g.y - g.vy * .16;
        // Halen er tynd og svag, hovedet lille og lyst
        x.globalAlpha = a * .4; x.lineWidth = 1; x.beginPath(); x.moveTo(g.x, g.y); x.lineTo(hx, hy); x.stroke(); x.globalAlpha = a; x.lineWidth = 1.9 - u; x.beginPath(); x.moveTo(g.x, g.y); x.lineTo(g.x - g.vx * .035 - .3, g.y - g.vy * .035 - .3); x.stroke();
      }
    }
    x.globalAlpha = 1;
  };
  /** Varmt lys bag skjoldet, når der rulles meget langsomt: 10-220 punkter det seneste sekund */
  const stearinlys = (nu, dt) => {
    if (!jul || !e.lys) return; stier.push([nu, sy]); while (stier.length && nu - stier[0][0] > 1000) stier.shift();
    let vej = 0; for (let i = 1; i < stier.length; i++) vej += Math.abs(stier[i][1] - stier[i - 1][1]);
    lys += ((vej > 10 && vej < 220 ? 1 : 0) - lys) * Math.min(1, dt * 1.6); const ud = lys < .02 ? 0 : Math.round(lys * (.88 + .08 * Math.sin(nu / 170) + .04 * Math.sin(nu / 61)) * 100) / 100;
    if (ud !== lysSat) { lysSat = ud; document.querySelector(".site-header .logo")?.style.setProperty("--ht-lys", ud); }
  };
  let rullet = 0, rulTid = -1e9;
  const loekke = (nu) => {
    raf = requestAnimationFrame(loekke); // Højst 60 billeder på skærme med 120 Hz, og 30 på langsomme enheder. Lærredet følger selv med siden, så mens en langsom enhed ruller, er 8 nok
    const ruller = trin > 1 && window.scrollY !== rullet; if (ruller) { rullet = window.scrollY; rulTid = nu; }
    if (nu - sidst < (trin < 2 ? 15 : nu - rulTid < 160 ? 120 : 30)) return;
    const gik = nu - (sidst || nu), dt = Math.min(.05, gik / 1000); sidst = nu;
    if (nu - soeg > 1000) { soeg = nu; maal(); find(); }
    tegn(dt); stearinlys(nu, dt);
    // Kan enheden ikke følge med i et sekund, sættes mængden et trin ned
    if (gik > 0 && gik < 400 && nu - rulTid > 400) tider.push(gik); if (tider.length >= 30) { const snit = tider.reduce((a, b) => a + b) / tider.length; tider = []; if (snit > (trin > 1 ? 42 : 24) && trin < 3) { trin++; B = 0; maal(); fyld(true); laerred.dataset.trin = trin; tegn(0); } }
  };
  // Mindre bevægelse: ét stille billede, der kun tegnes igen, når der rulles, eller siden ændrer sig
  let venter = 0; const stille = () => { cancelAnimationFrame(venter); venter = requestAnimationFrame(() => { maal(); find(); billede = 0; if (B) tegn(0); }); };
  const synlig = () => { cancelAnimationFrame(raf); sidst = 0; tider = []; stier = []; if (!document.hidden && !doed) raf = requestAnimationFrame(loekke); };
  const P = { passive: true }, lyt = [[window, "pointermove", mus, P], [window, "touchmove", finger, P], [window, "touchstart", ned, P], [document, "click", klik]]; lyt.forEach(([a, b, c, d]) => a.addEventListener(b, c, d));
  // Sneen på "Book tid", bundbjælken på mobil og sidefoden er lavet af den samme sne (styles/hoejtid.css)
  // Billederne laves i pauser, så siden er færdig først
  const rod = document.documentElement.style, senere = window.requestIdleCallback ?? ((f) => setTimeout(f, 200)); if (jul) for (const f of [() => rod.setProperty("--ht-knap", strimmelBillede(150, 13)), () => rod.setProperty("--ht-bar", strimmelBillede(420, 13, { ender: false, fyld: .8 })), () => rod.setProperty("--ht-fod", strimmelBillede(900, 22, { ender: false }))]) senere(f);
  if (v.type === "paaske") rod.setProperty("--ht-graes", graesBillede());
  laerred.dataset.trin = trin; const o = new ResizeObserver(() => { soeg = 0; if (v.rolig) stille(); }); o.observe(document.body);
  if (v.rolig) { window.addEventListener("scroll", stille, P); stille(); document.fonts?.ready.then(stille); } else { document.addEventListener("visibilitychange", synlig); synlig(); }
  return {
    side(s) { side = s; soeg = 0; if (v.rolig) stille(); }, midnat,
    fjernFrost() { if (frost) { frost.slut = true; stille(); } },
    slut() { doed = true; cancelAnimationFrame(raf); cancelAnimationFrame(venter); o.disconnect(); lyt.forEach(([a, b, c]) => a.removeEventListener(b, c)); window.removeEventListener("scroll", stille); document.removeEventListener("visibilitychange", synlig); document.documentElement.classList.remove("ht-peg"); document.querySelector(".site-header .logo")?.style.removeProperty("--ht-lys"); },
  };
}
