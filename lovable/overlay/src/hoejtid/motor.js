/**
 * Tegner højtidseffekten på et lærred. Figurerne tegnes én gang på forhånd, så hvert billede kun flytter dem: det holder siden let.
 * Står stille, når fanen er skjult. Kaldes ikke, når den besøgende har bedt om mindre bevægelse
 */
const T = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), en = (l) => l[Math.floor(Math.random() * l.length)];

function figur(b, h, tegn, skygge = "rgba(70, 55, 35, .5)") {
  const s = 2, luft = 4, c = document.createElement("canvas");
  c.width = (b + luft * 2) * s; c.height = (h + luft * 2) * s;
  const x = c.getContext("2d"); x.scale(s, s); x.translate(b / 2 + luft, h / 2 + luft);
  x.shadowColor = skygge; x.shadowBlur = 3; x.shadowOffsetY = 1;
  tegn(x); return { c, b: b + luft * 2, h: h + luft * 2 };
}
/** Et fnug, der ligner et lille stykke klippet papir */
const fnug = (r, f = "#fff") => figur(r * 2, r * 2, (x) => {
  const n = 6, p = Array.from({ length: n }, (_, i) => [Math.cos((i / n) * T) * r * rnd(.6, 1), Math.sin((i / n) * T) * r * rnd(.6, 1)]);
  x.fillStyle = f; x.beginPath();
  p.forEach(([a, b], i) => { const [c, d] = p[(i + 1) % n]; x[i ? "quadraticCurveTo" : "moveTo"](...(i ? [a, b, (a + c) / 2, (b + d) / 2] : [(a + c) / 2, (b + d) / 2])); });
  x.quadraticCurveTo(...p[0], (p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2); x.fill();
});
const krystal = (r, f = "#fff") => figur(r * 2, r * 2, (x) => {
  x.strokeStyle = f; x.lineWidth = 1.3; x.lineCap = "round"; x.beginPath();
  for (let i = 0; i < 6; i++) { x.rotate(T / 6); x.moveTo(0, 0); x.lineTo(0, -r); x.moveTo(0, -r * .6); x.lineTo(r * .24, -r * .84); x.moveTo(0, -r * .6); x.lineTo(-r * .24, -r * .84); }
  x.stroke();
});
const hjerte = (r, f) => figur(r * 2, r * 2, (x) => { x.fillStyle = f; x.beginPath(); x.moveTo(0, r * .9); x.bezierCurveTo(-r * 1.5, -r * .1, -r * .75, -r * 1.15, 0, -r * .4); x.bezierCurveTo(r * .75, -r * 1.15, r * 1.5, -r * .1, 0, r * .9); x.fill(); }, "rgba(70, 20, 20, .22)");
const blad = (r, f) => figur(r * 1.3, r * 2, (x) => { x.fillStyle = f; x.beginPath(); x.moveTo(0, r); x.bezierCurveTo(-r, r * .2, -r * .6, -r, 0, -r * .8); x.bezierCurveTo(r * .6, -r, r, r * .2, 0, r); x.fill(); }, "rgba(80, 65, 20, .28)");
const aeg = (r, f, s) => figur(r * 1.6, r * 2, (x) => {
  x.fillStyle = f; x.beginPath(); x.moveTo(0, -r); x.bezierCurveTo(r * .62, -r, r * .8, r * .1, r * .74, r * .36); x.bezierCurveTo(r * .62, r * 1.2, -r * .62, r * 1.2, -r * .74, r * .36); x.bezierCurveTo(-r * .8, r * .1, -r * .62, -r, 0, -r); x.fill();
  x.shadowColor = "transparent"; x.clip(); x.strokeStyle = s; x.lineWidth = r * .16;
  for (const y of [-.25, .4]) { x.beginPath(); for (let i = -4; i <= 4; i++) x[i === -4 ? "moveTo" : "lineTo"](i * r * .22, r * y + (i % 2 ? r * .13 : -r * .13)); x.stroke(); }
});
const strimmel = (f) => figur(4, 9, (x) => { x.fillStyle = f; x.fillRect(-1.6, -4.5, 3.2, 9); }, "rgba(70, 55, 35, .25)");
const GULD = ["#b8955e", "#d6b46a", "#e8d3a0", "#8f6f3c"];

/** areal: så mange kvadratpunkter pr. figur. v: fart i punkter pr. sekund (minus = opad) */
const SLAGS = {
  jul: { areal: 19000, maks: 80, v: [16, 42], sving: 16, drej: .5, lav: () => [...Array.from({ length: 8 }, (_, i) => fnug(2.2 + i * .5)), fnug(3, "#d9cbb4"), fnug(4, "#d9cbb4"), krystal(8), krystal(10, "#cdbb9c")] },
  nytaar: { areal: 52000, maks: 26, v: [22, 48], sving: 20, drej: 1.6, vend: true, fyr: true, lav: () => GULD.map(strimmel) },
  valentin: { areal: 46000, maks: 28, v: [-34, -14], sving: 18, drej: .25, tip: .35, lav: () => [["#a83f4b", 6], ["#c96f76", 8], ["#e3aeb0", 5], ["#b8955e", 5], ["#c96f76", 4]].map(([f, r]) => hjerte(r, f)) },
  paaske: { areal: 40000, maks: 32, v: [18, 40], sving: 24, drej: .8, vend: true, lav: () => [...["#f2cf57", "#f7e29a", "#fffaf0", "#b9cf95", "#f3d9c8"].map((f, i) => blad(6 + (i % 3), f)), aeg(8, "#f6e3a1", "#c79a3b"), aeg(9, "#cfe0c3", "#7d9a63"), aeg(8, "#f3d5cc", "#b97f6d")] },
};

export function start(laerred, type) {
  const S = SLAGS[type], x = laerred.getContext("2d");
  if (!S || !x) return () => {};
  const figurer = S.lav(); let B = 0, H = 0, dele = [], ild = [], ur = 0, sidst = 0, naeste = .8;
  const ny = (overalt) => { const d = rnd(.55, 1), v = rnd(...S.v) * d; return { f: en(figurer), d, v, x: rnd(-10, B + 10), y: overalt ? rnd(0, H) : v > 0 ? -20 : H + 20, fase: rnd(0, T), takt: rnd(.4, 1.1), r: S.tip ? rnd(-S.tip, S.tip) : rnd(0, T), dr: rnd(-S.drej, S.drej) }; };
  const maal = () => {
    const b = laerred.clientWidth, h = laerred.clientHeight; if (!b || !h || (b === B && Math.abs(h - H) < 2)) return;
    const p = Math.min(window.devicePixelRatio || 1, 2), foerste = !B; B = b; H = h; laerred.width = b * p; laerred.height = h * p; x.setTransform(p, 0, 0, p, 0, 0);
    const n = Math.max(12, Math.min(S.maks, Math.round((b * h) / S.areal)));
    dele = foerste ? Array.from({ length: n }, () => ny(true)) : [...dele, ...Array.from({ length: Math.max(0, n - dele.length) }, () => ny(true))].slice(0, n);
  };
  const smaeld = () => { const cx = rnd(B * .1, B * .9), cy = rnd(H * .2, H * .6), n = 44, kraft = rnd(150, 230) * Math.min(1, .55 + H / 1400), f = en(GULD); for (let i = 0; i < n; i++) { const a = (i / n) * T + rnd(-.05, .05), k = kraft * (i % 2 ? 1 : .62); ild.push({ x: cx, y: cy, vx: Math.cos(a) * k, vy: Math.sin(a) * k, t: 0, l: rnd(1.6, 2.3), f: i % 2 ? f : "#b8862f" }); } };
  const tegn = (nu) => {
    ur = requestAnimationFrame(tegn);
    const dt = Math.min(.05, (nu - (sidst || nu)) / 1000); sidst = nu; x.clearRect(0, 0, B, H);
    dele.forEach((p, i) => {
      p.fase += dt * p.takt; p.y += p.v * dt; p.r += S.tip ? 0 : p.dr * dt;
      if (p.v > 0 ? p.y > H + 20 : p.y < -20) p = dele[i] = ny(false);
      x.save(); x.globalAlpha = .55 + p.d * .45; x.translate(p.x + Math.sin(p.fase) * S.sving * p.d, p.y); x.rotate(p.r); if (S.vend) x.scale(Math.cos(p.fase * 1.7) * .75 + .25, 1);
      x.drawImage(p.f.c, -p.f.b / 2, -p.f.h / 2, p.f.b, p.f.h); x.restore();
    });
    if (!S.fyr) return;
    if ((naeste -= dt) < 0) { smaeld(); naeste = rnd(1.6, 3.2); }
    ild = ild.filter((g) => (g.t += dt) < g.l); x.lineCap = "round"; x.lineWidth = 2;
    for (const g of ild) { const br = Math.exp(-1.9 * dt); g.vx *= br; g.vy = g.vy * br + 26 * dt; g.x += g.vx * dt; g.y += g.vy * dt; x.globalAlpha = Math.max(0, Math.min(1, 1.7 * (1 - g.t / g.l))); x.strokeStyle = g.f; x.beginPath(); x.moveTo(g.x, g.y); x.lineTo(g.x - g.vx * .14 - .5, g.y - g.vy * .14 - .5); x.stroke(); }
    x.globalAlpha = 1;
  };
  const synlig = () => { cancelAnimationFrame(ur); sidst = 0; if (!document.hidden) ur = requestAnimationFrame(tegn); };
  maal(); const o = new ResizeObserver(maal); o.observe(laerred); document.addEventListener("visibilitychange", synlig); synlig();
  return () => { cancelAnimationFrame(ur); o.disconnect(); document.removeEventListener("visibilitychange", synlig); };
}
