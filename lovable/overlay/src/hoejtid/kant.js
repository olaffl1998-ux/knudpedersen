import { rnd } from "./figurer";
import { boelger, tegnSne } from "./sne";
/**
 * En kant med sne. Den er et lille lærred inde i det kort eller den header, den ligger på, så browseren flytter de to sammen. Intet regnes ud, når der rulles.
 * Laget vokser med en CSS-animation (styles/hoejtid.css). Lærredet males kun om, når sneen fejes, og når den vokser igen.
 */
const K = 2, LUFT = 4, VENTER = 30, VOKSER = 8;
export function lavKant(vaert, { hoejde, inde = false, rolig }) {
  const c = document.createElement("canvas"), x = c.getContext("2d"), hel = document.createElement("canvas"), H = hoejde + LUFT * 2, q = Math.min(2, window.devicePixelRatio || 1);
  c.className = `ht-kant${rolig ? " ht-kant--stille" : ""}`; c.setAttribute("aria-hidden", "true"); c.style.height = `${H}px`; c.style.top = `${inde ? 0 : -hoejde - LUFT}px`;
  let b = 0, g = [], vent = [], ur = 0; vaert.append(c);
  const lav = () => {
    const ny = Math.round(vaert.clientWidth); if (!ny || Math.abs(ny - b) < 2) return; b = ny; c.width = hel.width = b * q; c.height = hel.height = H * q;
    const w = boelger(), fin = boelger(), korn = Array.from({ length: 599 }, Math.random), y = hel.getContext("2d"), p = [];
    for (let i = 0; i <= b / 1.5; i++) { const a = i * 1.5; p.push([a, hoejde + LUFT, hoejde * Math.sqrt(Math.max(0, Math.min(1, a / 9, (b - a) / 9))) * (.4 + .5 * w(a / 39) + .14 * fin(a / 7.5))]); }
    y.scale(q, q); tegnSne(y, p, (i) => korn[i % 599], 1.4); g = new Array(Math.ceil(b / K)).fill(1); vent = g.map(() => 0); x.drawImage(hel, 0, 0);
  };
  const mal = () => { x.clearRect(0, 0, c.width, c.height); for (let i = 0; i < g.length; i++) { let n = i; while (n + 1 < g.length && g[n + 1] === g[i]) n++; const d = Math.round(H * q * (1 - g[i])); if (g[i] > .01) x.drawImage(hel, i * K * q, 0, (n - i + 1) * K * q, H * q - d, i * K * q, d, (n - i + 1) * K * q, H * q - d); i = n; } };
  // Fire gange i sekundet, og kun mens noget skal vokse
  const gro = () => { let mere = false, ny = false; for (let i = 0; i < g.length; i++) { if (g[i] >= 1) continue; mere = true; if (vent[i] > 0) vent[i] -= .25; else { g[i] = Math.min(1, Math.round((g[i] + .25 / VOKSER) * 100) / 100); ny = true; } } if (ny) mal(); if (!mere) { clearInterval(ur); ur = 0; } };
  const o = new ResizeObserver(lav); o.observe(vaert); lav();
  const io = new IntersectionObserver(([e]) => { G.synlig = e.isIntersecting; if (e.isIntersecting) c.classList.add("er-i-gang"); }); io.observe(c);
  const G = {
    vaert, synlig: false,
    /** Fejer fra (x0, y0) til (x1, y1) i skærmens koordinater. Giver de steder tilbage, hvor der lå sne */
    fej(x0, y0, x1, y1, r) {
      const f = c.getBoundingClientRect(), ky = f.bottom - LUFT; if (Math.min(y0, y1) > ky + r || Math.max(y0, y1) < ky - r - hoejde || Math.max(x0, x1) < f.left - r || Math.min(x0, x1) > f.right + r) return [];
      const ud = [], i0 = Math.max(0, Math.floor((Math.min(x0, x1) - r - f.left) / K)), i1 = Math.min(g.length - 1, Math.ceil((Math.max(x0, x1) + r - f.left) / K));
      for (let i = i0; i <= i1; i++) { const kant = Math.min(i - i0, i1 - i) * K, rest = kant < 6 ? 1 - kant / 6 : 0; if (g[i] > .4 && rest < .5) ud.push([f.left + i * K, ky - rnd(0, hoejde * .7)]); g[i] = Math.min(g[i], Math.round(rest * 10) / 10); vent[i] = VENTER + rnd(0, 4); }
      if (i1 >= i0) { mal(); ur ||= setInterval(gro, 250); } return ud;
    },
    slut() { clearInterval(ur); o.disconnect(); io.disconnect(); c.remove(); },
  };
  return G;
}
