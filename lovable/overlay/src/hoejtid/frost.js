import { T, rnd } from "./figurer";
/** Rimfrost på "I fokus"-billedet, som på et koldt butiksvindue. Tegnes på sit eget lærred én gang og tørres derefter væk */
const FROST_VAEK = 6, TONER = 1.1, PENSEL = 36;

/** Blød tilfældighed i to dimensioner */
function skyer(n = 64) { const g = Float32Array.from({ length: n * n }, Math.random), b = (t) => t * t * (3 - 2 * t); return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = b(x - i), w = b(y - j), q = (a, c) => g[(((j + c) % n + n) % n) * n + (((i + a) % n + n) % n)]; return (q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - w) + (q(0, 1) * (1 - u) + q(1, 1) * u) * w; }; }

/** Laves i små bidder (yield), så siden aldrig står stille imens */
function* rim(b, h) {
  const p = Math.min(1.5, window.devicePixelRatio || 1), c = document.createElement("canvas"); c.width = Math.ceil(b * p); c.height = Math.ceil(h * p); const x = c.getContext("2d");
  // 1. Dug og fin rim: tættest langs karmen og i hjørnerne, tyndest over uret
  const w = Math.ceil(b / 2), v = Math.ceil(h / 2), d = document.createElement("canvas"); d.width = w; d.height = v; const dx = d.getContext("2d"), im = dx.createImageData(w, v), sk = skyer();
  const taet = (px, py) => { const kx = Math.min(px, b - px) / b, ky = Math.min(py, h - py) / h, k = Math.min(1, Math.min(kx, ky) * 3.1), hj = Math.hypot(Math.max(0, .5 - kx - .22), Math.max(0, .5 - ky - .22)); return Math.max(0, Math.min(1, (1 - k) * .95 + hj * .9)); };
  for (let j = 0; j < v; j++) { if (j % 6 === 0) yield; for (let i = 0; i < w; i++) { const n = sk(i / 47, j / 47) * .3 + sk(i / 13 + 9, j / 13) * .22 + sk(i / 4.1, j / 4.1 + 5) * .24 + Math.random() * .24, a = .34 + taet(i * 2, j * 2) * .5 + (n - .5) * .4, o = (j * w + i) * 4; im.data[o] = 232 + n * 23; im.data[o + 1] = 240 + n * 15; im.data[o + 2] = 250; im.data[o + 3] = 255 * Math.max(.16, Math.min(.9, a)); } }
  dx.putImageData(im, 0, 0); x.imageSmoothingQuality = "high"; x.drawImage(d, 0, 0, c.width, c.height); x.scale(p, p);
  // 2. Isfjer: buede stængler med tætte, fine nåle, der vokser ind fra karmen
  x.lineCap = "round"; x.strokeStyle = "#fff";
  const fjer = (px, py, a, l, st) => {
    const n = Math.round(l / 2.1), krum = rnd(-.012, .012) * (60 / l); let q = px, z = py;
    for (let i = 0; i < n; i++) {
      const u = i / n, nx = q + Math.cos(a) * 2.1, ny = z + Math.sin(a) * 2.1; x.globalAlpha = (.5 - .3 * u) * st; x.lineWidth = 1.1 - .7 * u; x.beginPath(); x.moveTo(q, z); x.lineTo(nx, ny); x.stroke();
      const nl = l * .2 * Math.sin(Math.PI * Math.min(1, u * .86 + .14)) * rnd(.55, 1.1);
      for (const s of [-1, 1]) { const na = a + s * rnd(.62, .92), mx = nx + Math.cos(na) * nl * .6, my = ny + Math.sin(na) * nl * .6; x.globalAlpha = rnd(.1, .32) * st; x.lineWidth = rnd(.35, .75); x.beginPath(); x.moveTo(nx, ny); x.quadraticCurveTo(mx, my, nx + Math.cos(na - s * .16) * nl, ny + Math.sin(na - s * .16) * nl); x.stroke(); }
      q = nx; z = ny; a += krum + rnd(-.03, .03);
    }
  };
  // Fjerene vokser i vifter fra samme punkt, tættest og længst i hjørnerne
  const kort = Math.min(b, h), antal = Math.round((b + h) / 30);
  for (let i = 0; i < antal; i++) {
    const side = Math.random() * (b + h) < b ? (i % 2 ? 0 : 1) : i % 2 ? 2 : 3, m = side < 2 ? b : h, o = Math.random() < .45 ? (Math.random() < .5 ? rnd(0, .2) : rnd(.8, 1)) * m : rnd(0, m), hj = Math.abs(o / m - .5) * 2;
    const ind = (.5 - o / m) * .9, retning = [T / 4 - ind, -T / 4 + ind, ind, T / 2 - ind][side], [ox, oy] = [[o, -2], [o, h + 2], [-2, o], [b + 2, o]][side], l = kort * rnd(.1, .19) * (.55 + hj * 1.05), vifte = 3 + Math.round(rnd(0, 3));
    yield; for (let k = 0; k < vifte; k++) { const u = vifte > 1 ? k / (vifte - 1) - .5 : 0; fjer(ox, oy, retning + u * rnd(1.1, 1.7), l * (1 - Math.abs(u) * .7) * rnd(.75, 1.1), rnd(.6, 1)); }
  }
  x.fillStyle = "#fff"; for (let i = 0; i < (b * h) / 260; i++) { const px = rnd(0, b), py = rnd(0, h), t = taet(px, py); x.globalAlpha = rnd(.1, .3 + t * .5); const r = rnd(.4, 1.3); x.fillRect(px, py, r, r); }
  x.globalAlpha = 1; return { c, x, p };
}
/** Fingerspidsen: ujævn kant, så strøget ligner et rigtigt strøg på duggen */
let pensler;
const lavPensler = () => Array.from({ length: 5 }, () => { const c = document.createElement("canvas"); c.width = c.height = PENSEL * 2; const x = c.getContext("2d"); for (let i = 0; i < 16; i++) { const a = rnd(0, T), l = i ? rnd(0, PENSEL * .42) : 0, r = i ? rnd(PENSEL * .3, PENSEL * .55) : PENSEL * .72, px = PENSEL + Math.cos(a) * l, py = PENSEL + Math.sin(a) * l, g = x.createRadialGradient(px, py, r * .5, px, py, r); g.addColorStop(0, `rgba(0,0,0,${i ? .5 : .85})`); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, PENSEL * 2, PENSEL * 2); } return c; });

export function lavFrost(el, tekst) {
  let is = null, laves = null, b = 0, h = 0, ur = -1, roert = false, vis = 1, frem = 1;
  const F = {
    el, synlig: false, x: 0, y: 0, slut: false,
    maal(sx, sy, vh, straks) {
      if (F.slut) return; const r = el.getBoundingClientRect(); F.synlig = r.width > 0 && r.bottom > 0 && r.top < vh; F.naer = r.width > 0 && r.top < vh * 2.5 && r.bottom > -vh;
      if (r.width > 0 && ((!is && !laves) || Math.abs(r.width - b) > 3 || Math.abs(r.height - h) > 60)) { b = r.width; h = r.height; is = null; laves = rim(b, h); }
      if (straks) { F.arbejd(1e4); frem = 1; }
      F.x = r.left + sx; F.y = r.top + sy; F.b = b; F.h = h;
      // Uret går, når det meste af ruden er på skærmen
      if (is && ur < 0 && Math.min(r.bottom, vh) - Math.max(r.top, 0) > Math.min(r.height, vh) * .55) ur = 0;
    },
    /** Laver isen færdig lidt ad gangen: højst ms millisekunder pr. billede, og før ruden er rullet frem */
    arbejd(ms) { if (!laves) return; const t = performance.now(); for (let q = laves.next(); ; q = laves.next()) { if (q.done) { is = q.value; laves = null; frem = 0; return; } if (performance.now() - t > ms) return; } },
    gaa(dt) { if (F.naer) F.arbejd(F.synlig ? 9 : 3); if (F.synlig) frem = Math.min(1, frem + dt * 2.5); if (ur >= 0) ur += dt; if (roert) vis = Math.max(0, vis - dt * 3); if (ur > FROST_VAEK) F.slut = true; },
    /** Tørrer fra (x0, y0) til (x1, y1). Sandt, når musen eller fingeren er på ruden */
    toer(x0, y0, x1, y1) {
      if (F.slut || !is || x1 < F.x - PENSEL || x1 > F.x + b + PENSEL || y1 < F.y - PENSEL || y1 > F.y + h + PENSEL) return false;
      pensler ??= lavPensler(); is.x.globalCompositeOperation = "destination-out"; const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 9));
      for (let i = 1; i <= n; i++) is.x.drawImage(pensler[i % 5], x0 + ((x1 - x0) * i) / n - F.x - PENSEL, y0 + ((y1 - y0) * i) / n - F.y - PENSEL);
      is.x.globalCompositeOperation = "source-over"; roert = true; return true;
    },
    tegn(x) {
      if (F.slut || !is) return; const a = ur > FROST_VAEK - TONER ? Math.max(0, (FROST_VAEK - ur) / TONER) : frem;
      x.globalAlpha = a; x.drawImage(is.c, F.x, F.y, b, h);
      if (vis > 0 && tekst) { x.globalAlpha = a * vis; x.font = '500 13px Inter, sans-serif'; x.textAlign = "center"; x.textBaseline = "middle"; const w = x.measureText(tekst).width + 32, my = F.y + h - 42; x.fillStyle = "rgba(247, 250, 253, .86)"; x.beginPath(); if (x.roundRect) x.roundRect(F.x + b / 2 - w / 2, my - 16, w, 32, 16); else x.rect(F.x + b / 2 - w / 2, my - 16, w, 32); x.fill(); x.fillStyle = "#2a2522"; x.fillText(tekst, F.x + b / 2, my + .5); }
      x.globalAlpha = 1;
    },
  };
  return F;
}
export const PENSEL_R = PENSEL * .75;
