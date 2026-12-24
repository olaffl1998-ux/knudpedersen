import { T, glimt, rnd } from "./figurer";
/**
 * Rimfrost på "I fokus"-billedet, som på et koldt butiksvindue. Isen er et lærred inde i selve billedfeltet, så den sidder fast på det, når der rulles.
 * Den tegnes én gang i browserens pauser og ændres derefter kun, når nogen tørrer på ruden. Den toner ud med CSS.
 */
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

/** knap: tekst på knappen ved mindre bevægelse, hvor isen ellers står stille */
export function lavFrost(vaert, { tekst, knap, rolig }) {
  const boks = document.createElement("div"); boks.className = "ht-is"; boks.setAttribute("aria-hidden", "true"); vaert.append(boks);
  let is = null, laves = null, slut = false, vist = false, visY = 0, rulT = -1e9, ur = 0, venter = 0, k = null;
  const pause = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 400 }) : (f) => setTimeout(() => f({ timeRemaining: () => 6 }), 30);
  const fjern = (smelt) => { if (slut) return; slut = true; clearTimeout(ur); clearTimeout(venter); window.removeEventListener("scroll", rul); if (smelt === true) boks.classList.add("er-smeltet"); else boks.classList.add("er-vaek"); io.disconnect(); io2.disconnect(); k?.remove(); setTimeout(() => boks.remove(), rolig ? 0 : TONER * 1000); };
  const faerdig = (r) => {
    is = r; r.c.className = "ht-is__rude"; boks.append(r.c);
    if (!rolig) {
      const h = document.createElement("span"); h.className = "ht-is__tekst"; h.textContent = tekst; boks.append(h);
      for (let i = 0; i < 9; i++) { const f = glimt(6).c, langs = rnd(4, 94), ud = rnd(2, 7), s = i % 4; f.className = "ht-is__glimt"; f.style.cssText = `width:20px;height:20px;animation-delay:${rnd(0, 2.4)}s;left:${[langs, langs, ud, 97 - ud][s]}%;top:${[ud, 95 - ud, langs, langs][s]}%`; boks.append(f); }
    } else { k = document.createElement("button"); k.type = "button"; k.className = "ht-frost"; k.textContent = knap; k.addEventListener("click", fjern); vaert.append(k); }
    if (rolig) boks.classList.add("er-klar"); taend();
  };
  const arbejd = (d) => { if (slut) return; const t = performance.now(), maks = Math.max(3, Math.min(8, d.timeRemaining())); for (let n = laves.next(); ; n = laves.next()) { if (n.done) { faerdig(n.value); return; } if (performance.now() - t > maks) { pause(arbejd); return; } } };
  // Isen laves, når ruden er halvanden skærm væk. Den kommer frem, når man står stille ved billedet, og smelter, så snart man ruller videre
  let godtSynlig = false; const taend = () => {
    clearTimeout(venter); if (!is || !godtSynlig || vist || rolig || slut) return; const ro = performance.now() - rulT; if (ro < 250) { venter = setTimeout(taend, 260 - ro); return; }
    vist = true; visY = window.scrollY; boks.classList.add("er-klar"); ur = setTimeout(fjern, (FROST_VAEK - TONER) * 1000);
  };
  const rul = () => { rulT = performance.now(); if (!vist) taend(); else if (Math.abs(window.scrollY - visY) > 24) fjern(true); }; if (!rolig) window.addEventListener("scroll", rul, { passive: true });
  const io = new IntersectionObserver(([e]) => {
    const r = e.boundingClientRect; if (!laves && r.width && e.isIntersecting) { laves = rim(r.width, r.height); pause(arbejd); }
  }, { rootMargin: "150% 0px", threshold: 0 });
  // Uden margen: hvor meget af ruden er synlig lige nu
  const io2 = new IntersectionObserver(([e]) => { F.synlig = e.isIntersecting; godtSynlig = e.intersectionRect.height > Math.min(e.boundingClientRect.height, window.innerHeight) * .55; taend(); }, { threshold: [0, .2, .4, .5, .56, .7, .9] });
  const F = {
    vaert, synlig: false,
    /** Tørrer fra (x0, y0) til (x1, y1) i skærmens koordinater. Sandt, når musen eller fingeren er på ruden */
    toer(x0, y0, x1, y1) {
      if (!vist || slut || rolig) return false; const f = vaert.getBoundingClientRect(); if (x1 < f.left - PENSEL || x1 > f.right + PENSEL || y1 < f.top - PENSEL || y1 > f.bottom + PENSEL) return false;
      pensler ??= lavPensler(); const sx = is.c.width / is.p / f.width, sy = is.c.height / is.p / f.height; is.x.globalCompositeOperation = "destination-out"; const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 9));
      for (let i = 1; i <= n; i++) is.x.drawImage(pensler[i % 5], (x0 + ((x1 - x0) * i) / n - f.left) * sx - PENSEL, (y0 + ((y1 - y0) * i) / n - f.top) * sy - PENSEL);
      is.x.globalCompositeOperation = "source-over"; boks.classList.add("er-roert"); return true;
    },
    slut() { slut = true; clearTimeout(ur); clearTimeout(venter); window.removeEventListener("scroll", rul); io.disconnect(); io2.disconnect(); boks.remove(); k?.remove(); },
  };
  io.observe(vaert); io2.observe(vaert); return F;
}
export const PENSEL_R = PENSEL * .75;
