import { rnd } from "./figurer";
import { boelger, tegnSne } from "./sne";
/**
 * Sne, der lægger sig på en kant. Laget består af søjler, som vokser hver for sig, og tegnes på sit eget lille lærred, der kun males om, når det har ændret sig.
 * Kanten er enten overkanten af en kasse eller bogstavernes egen overside, så sneen aldrig ligger hen over tekst.
 */
const TRIN = 1.5, VOKSER = 20, VENTER = 30, LUFT = 5;

/** Bogstavernes overside på første linje: afstanden fra overskriftens top til det øverste blæk i hver søjle. null = intet blæk */
function bogstavkant(el, bredde) {
  const st = getComputedStyle(el), r0 = el.getBoundingClientRect(), v = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), tegn = [];
  let linje = null;
  ud: for (let n = v.nextNode(); n; n = v.nextNode()) {
    if (n.parentElement !== el) continue; // små linjer over overskriften (mærkenavnet) springes over
    for (let i = 0; i < n.data.length; i++) {
      if (!n.data[i].trim()) continue;
      const g = document.createRange(); g.setStart(n, i); g.setEnd(n, i + 1); const r = g.getBoundingClientRect(); if (!r.width) continue;
      linje ??= r.top; if (r.top - linje > r.height * .5) break ud;
      tegn.push([n.data[i], r.left - r0.left, r.top - r0.top, r.height]);
    }
  }
  if (!tegn.length) return null;
  const s = 2, h = Math.ceil(tegn[0][2] + tegn[0][3]) + 4, c = document.createElement("canvas"); c.width = Math.ceil(bredde * s); c.height = h * s;
  const x = c.getContext("2d", { willReadFrequently: true }); x.scale(s, s); x.font = `${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
  const m = x.measureText("Hg"), op = m.fontBoundingBoxAscent, ned = m.fontBoundingBoxDescent;
  for (const [t, l, top, hoejde] of tegn) x.fillText(st.textTransform === "uppercase" ? t.toUpperCase() : t, l, top + (hoejde - op - ned) / 2 + op);
  const d = x.getImageData(0, 0, c.width, c.height).data, k = [];
  for (let i = 0; i * TRIN < bredde; i++) { const a = Math.min(c.width - 1, Math.round(i * TRIN * s)); let y = null; for (let j = 0; j < c.height && y === null; j++) if (d[(j * c.width + a) * 4 + 3] > 90) y = j / s; k.push(y); }
  return { k, c, s };
}

export function lavLag(el, { maks, tekst = false, inde = 0 }) {
  let bredde = 0, kant = null, bogst = null, form = [], g = [], vent = [], korn = [], stykker = [], ny = true, malet = 0;
  const egen = document.createElement("canvas"), ex = egen.getContext("2d"); let dyb = 0;
  const lav = (b, straks) => {
    const n = Math.ceil(b / TRIN), w = boelger(), fin = boelger(); bredde = b; const blaek = tekst ? bogstavkant(el, b) : null; kant = blaek?.k ?? null; bogst = blaek; stykker = [];
    if (kant) {
      // Vandrette stykker af bogstaverne, hvor sne kan ligge. Stejle streger får ingen
      for (let i = 0; i < n; i++) { if (kant[i] == null) continue; let j = i; while (j + 1 < n && kant[j + 1] != null && Math.abs(kant[j + 1] - kant[j]) <= 1.1) j++; if ((j - i) * TRIN >= 4) stykker.push([i, j]); i = j; }
      form = new Array(n).fill(0); for (const [a, z] of stykker) for (let i = a; i <= z; i++) { const u = (i - a) / (z - a), l = (z - a) * TRIN; form[i] = Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)) * Math.min(1, .35 + l / 22) * (.8 + .25 * w(i / 6)); }
    } else {
      stykker = [[0, n - 1]]; form = Array.from({ length: n }, (_, i) => Math.sqrt(Math.max(0, Math.min(1, i / 6, (n - 1 - i) / 6))) * (.4 + .5 * w(i / 26) + .14 * fin(i / 5)));
    }
    dyb = kant ? Math.max(...kant.filter((q) => q != null), 0) : 0; const p = Math.min(2, window.devicePixelRatio || 1); egen.width = Math.ceil((b + LUFT * 2) * p); egen.height = Math.ceil((maks + dyb + LUFT * 2 + 3) * p); egen.dataset.p = p;
    const gl = g; g = Array.from({ length: n }, (_, i) => (straks ? 1 : gl[i] ?? 0)); vent = Array.from({ length: n }, (_, i) => vent[i] ?? rnd(0, 2)); korn = Array.from({ length: 599 }, Math.random); ny = true;
  };
  const mal = () => {
    const p = +egen.dataset.p, n = g.length; ex.setTransform(p, 0, 0, p, 0, 0); ex.clearRect(0, 0, egen.width, egen.height); ex.translate(LUFT, LUFT + maks);
    const h = (i) => { let s = 0, v = 0; for (let j = -3; j <= 3; j++) { const q = 4 - Math.abs(j); if (i + j >= 0 && i + j < n) { s += g[i + j] * q; v += q; } } return maks * form[i] * (s / v); };
    for (const [a, z] of stykker) { let r = []; for (let i = a; i <= z + 1; i++) { if (i <= z && g[i] > .02) { r.push([i * TRIN, kant ? kant[i] : 0, h(i)]); continue; } if (r.length) tegnSne(ex, r, (k) => korn[(k + a) % 599], tekst ? 0 : 1.4); r = []; } }
    // Bogstaverne skæres ud igen, så hverken sne eller skygge ligger hen over teksten
    if (bogst) { ex.globalCompositeOperation = "destination-out"; ex.drawImage(bogst.c, 0, 0, bogst.c.width / bogst.s, bogst.c.height / bogst.s); ex.globalCompositeOperation = "source-over"; }
  };
  const L = {
    el, synlig: false, x: 0, y: 0, b: 0,
    maal(sx, sy, vh, straks) {
      const r = el.getBoundingClientRect(); L.synlig = r.width > 0 && r.bottom > -20 && r.top < vh + 20; if (!L.synlig) return;
      // Bredden kan ændre sig lidt under animationer: laget måles kun om ved en rigtig ændring
      if (Math.abs(r.width - bredde) > 3) lav(r.width, straks);
      L.x = r.left + sx; L.y = r.top + sy + inde; L.b = r.width; L.top = r.top;
    },
    gro(dt) { let vokser = false; for (let i = 0; i < g.length; i++) { if (vent[i] > 0) vent[i] -= dt; else if (g[i] < 1) { g[i] = Math.min(1, g[i] + (dt / VOKSER) * 1.05); vokser = true; } } if (vokser && (malet += dt) > .25) { malet = 0; ny = true; } },
    /** Et fnug lander, hvis det passerer kanten her */
    land(x, y0, y1) {
      const i = Math.round((x - L.x) / TRIN); if (i < 2 || i >= g.length - 2 || !(form[i] > .2)) return false;
      const k = L.y + (kant ? kant[i] : 0); if (y0 > k || y1 < k) return false;
      for (let j = -5; j <= 5; j++) if (g[i + j] != null) { g[i + j] = Math.min(1, g[i + j] + .2 * (1 - Math.abs(j) / 6)); vent[i + j] = Math.min(vent[i + j], 2); } ny = true; return true;
    },
    /** Fejer søjlerne inden for r punkter af (x, y). Giver de steder tilbage, hvor der lå sne */
    fej(x, y, r) {
      const ud = [], i0 = Math.max(0, Math.floor((x - r - L.x) / TRIN)), i1 = Math.min(g.length - 1, Math.ceil((x + r - L.x) / TRIN));
      for (let i = i0; i <= i1; i++) { const k = L.y + (kant ? kant[i] ?? NaN : 0); if (!(Math.abs(y - k) < r + 6)) continue; if (g[i] > .12 && form[i] > .1) ud.push([L.x + i * TRIN, k - g[i] * form[i] * maks]); if (g[i]) ny = true; g[i] = 0; vent[i] = VENTER + rnd(0, 4); }
      return ud;
    },
    tegn(x) { if (!g.length) return; if (ny) { mal(); ny = false; } x.drawImage(egen, L.x - LUFT, L.y - LUFT - maks, egen.width / egen.dataset.p, egen.height / egen.dataset.p); },
  };
  return L;
}
