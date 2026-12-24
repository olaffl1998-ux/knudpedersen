import { T, figur, rnd } from "./figurer";
/** Tynde guldgrene i hjørnet af et afsnit. De vokser, mens afsnittet rulles ind, og svajer, når musen er i nærheden */
/** Æbleblomst med fem kronblade og støvdragere */
const blomst = (f) => figur(24, 24, (x) => {
  for (let i = 0; i < 5; i++) { x.save(); x.rotate((i * T) / 5 + rnd(-.08, .08)); const g = x.createRadialGradient(0, -2, 0, 0, -6, 9); g.addColorStop(0, "#fff"); g.addColorStop(.55, "#fffaf4"); g.addColorStop(1, f); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-6.5, -3, -6, -11, -1, -11.300); x.quadraticCurveTo(0, -10.300, 1, -11.300); x.bezierCurveTo(6, -11, 6.5, -3, 0, 0); x.fill(); x.restore(); }
  x.shadowColor = "transparent"; x.strokeStyle = "#d9b96a"; x.lineWidth = .5; x.fillStyle = "#b98a2e"; for (let i = 0; i < 12; i++) { const a = (i / 12) * T + rnd(-.1, .1), l = rnd(2.4, 4.2); x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * l, Math.sin(a) * l); x.stroke(); x.beginPath(); x.arc(Math.cos(a) * l, Math.sin(a) * l, .55, 0, T); x.fill(); }
}, "rgba(90, 60, 40, .42)");
let blomster;
function voks(stoerrelse) {
  const streger = [], knopper = [];
  const gren = (x, y, a, l, foedt, led, dybde) => {
    const n = dybde ? 5 : 11;
    for (let i = 0; i < n; i++) {
      const t0 = foedt + (i / n) * led, t1 = foedt + ((i + 1) / n) * led, nx = x + Math.cos(a) * (l / n), ny = y + Math.sin(a) * (l / n);
      streger.push({ x, y, nx, ny, t0, t1, b: Math.max(.6, (dybde ? 1 : 1.7) * (1 - i / (n * 1.4))) });
      if (!dybde && i > 1 && i < n - 1) { const s = i % 2 ? 1 : -1; gren(nx, ny, a + s * rnd(.5, .85), l * rnd(.16, .26), t1, .3, 1); }
      x = nx; y = ny; a += rnd(-.1, .1) + (dybde ? .05 : 0);
    }
    knopper.push({ x, y, t: Math.min(.97, foedt + led), r: dybde ? rnd(.32, .62) : .78, a: rnd(0, T), f: Math.random() < .6 ? 0 : 1 });
  };
  gren(0, 8, .12, stoerrelse, 0, .62, 0); gren(8, 0, T / 4 - .12, stoerrelse * .82, .06, .62, 0);
  return { streger, knopper };
}
export function lavGren(el, hjoerne, stoerrelse) {
  const { streger, knopper } = voks(stoerrelse), hoejre = hjoerne.includes("h"), nede = hjoerne.includes("n"); let p = 0, maal = 0, sving = 0, fart = 0, fase = rnd(0, T);
  const G = {
    el, synlig: false, x: 0, y: 0,
    maal(sx, sy, vh, straks) {
      const r = el.getBoundingClientRect(), y = nede ? r.bottom : r.top; G.synlig = r.width > 0 && y > -stoerrelse && y < vh + stoerrelse; G.x = (hoejre ? r.right : r.left) + sx; G.y = y + sy;
      // 0, når hjørnet kommer til syne forneden, og 1, når det er kommet en halv skærm op
      if (straks) p = maal = 1; else maal = Math.max(maal, Math.min(1, (vh - y) / (vh * .55)));
    },
    /** Musen er her, i sidens koordinater */
    roer(x, y, dx) { const lx = (x - G.x) * (hoejre ? -1 : 1), ly = (y - G.y) * (nede ? -1 : 1); if (lx > -10 && ly > -10 && lx < stoerrelse && ly < stoerrelse && Math.min(lx, ly) < 44) fart += Math.max(-.5, Math.min(.5, dx * .02)) || .02; },
    gaa(dt) { p += (maal - p) * Math.min(1, dt * 1.5); fart += (-sving * 26 - fart * 2.2) * dt; sving += fart * dt * 3; sving = Math.max(-.16, Math.min(.16, sving)); fase += dt; },
    tegn(x) {
      if (p < .01) return; x.save(); x.translate(G.x, G.y); x.scale(hoejre ? -1 : 1, nede ? -1 : 1); x.lineCap = "round"; blomster ??= [blomst("#f6e3da"), blomst("#eebfb4")];
      const v = (a, b) => { const l = Math.hypot(a, b) / stoerrelse, s = sving * l * l * stoerrelse; return [a + s * .4, b + s]; };
      // Grenen tegnes to gange: mørkt guld og et lyst skær på oversiden, så den ser rund ud
      for (const [farve, skub, tyk] of [["#8f6f3c", 0, 1], ["#dfc07c", -.35, .45]]) { x.strokeStyle = farve; for (const s of streger) { if (p <= s.t0) continue; const d = Math.min(1, (p - s.t0) / (s.t1 - s.t0)), [a, b] = v(s.x, s.y), [c, e] = v(s.x + (s.nx - s.x) * d, s.y + (s.ny - s.y) * d); x.lineWidth = s.b * tyk; x.beginPath(); x.moveTo(a, b + skub); x.lineTo(c, e + skub); x.stroke(); } }
      for (const k of knopper) { const d = Math.min(1, (p - k.t) / .14); if (d <= 0) continue; const [a, b] = v(k.x, k.y), f = blomster[k.f], q = k.r * d * (2 - d); x.save(); x.translate(a, b); x.rotate(k.a + (1 - d) * .8); x.drawImage(f.c, (-f.b / 2) * q, (-f.h / 2) * q, f.b * q, f.h * q); x.restore(); }
      x.restore();
    },
  };
  return G;
}
