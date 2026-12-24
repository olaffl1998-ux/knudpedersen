import { T, rnd } from "./figurer";
/**
 * Sne, der ligner sne: bløde klumper af fnug i tre afstande og et lag med korn, skygge og ujævn kant.
 * Hvid sne ses ikke på hjemmesidens lyse bund, så hvert fnug har en svag, kølig skygge, som i rigtig dagslys
 */
const SKYGGE = "88, 104, 132";
/** r: størrelse, uskarp: 0 = skarp, 1 = helt ude af fokus (tæt på øjet) */
export function snefnug(r, uskarp) {
  const s = 2, m = r * 1.9 + 3, c = document.createElement("canvas"); c.width = c.height = Math.ceil(m * 2 * s); const x = c.getContext("2d"); x.scale(s, s); x.translate(m, m);
  const plet = (px, py, q, f, a, kant) => { const g = x.createRadialGradient(px, py, 0, px, py, q); g.addColorStop(0, `rgba(${f}, ${a})`); g.addColorStop(kant, `rgba(${f}, ${a * .82})`); g.addColorStop(1, `rgba(${f}, 0)`); x.fillStyle = g; x.beginPath(); x.arc(px, py, q, 0, T); x.fill(); };
  plet(r * .1, r * .22, r * 1.75, SKYGGE, uskarp ? .16 : .34, .3);
  const n = r < 1.6 ? 2 : 7; for (let i = 0; i < n; i++) { const a = rnd(0, T), l = i ? rnd(.2, .62) * r : 0; plet(Math.cos(a) * l, Math.sin(a) * l * .85, r * (i ? rnd(.38, .7) : .8), "255, 255, 255", uskarp ? .4 : .92, uskarp ? .2 : .62); }
  return { c, b: c.width / s, h: c.height / s };
}
/** Tre afstande: langt væk (små og langsomme), midt imellem og tæt på (store, hurtige og uskarpe) */
export const SNE = [
  { andel: .52, v: [20, 34], sving: 7, a: [.6, .9], lav: () => Array.from({ length: 6 }, (_, i) => snefnug(.9 + i * .16, 0)) },
  { andel: .40, v: [38, 62], sving: 14, a: [.8, 1], land: true, lav: () => Array.from({ length: 9 }, (_, i) => snefnug(1.7 + i * .2, 0)) },
  { andel: .08, v: [84, 124], sving: 24, a: [.5, .75], lav: () => Array.from({ length: 4 }, (_, i) => snefnug(5 + i * 1.3, 1)) },
];

/** Glat tilfældighed i én dimension */
export function boelger(seed = rnd(0, 1e3)) { const f = [rnd(.9, 1.1), rnd(2.1, 2.6), rnd(4.7, 5.6)]; return (u) => .5 + .27 * Math.sin(u * f[0] + seed) + .15 * Math.sin(u * f[1] + seed * 1.7) + .08 * Math.sin(u * f[2] + seed * 2.3); }

/**
 * Tegner et snelag. punkter: [[x, bund, højde], …] fra venstre mod højre. Kornene er faste for hver plads, så laget ikke flimrer, mens det vokser
 */
export function tegnSne(x, punkter, korn, udhaeng = 0) {
  if (punkter.length < 2) return; const maks = Math.max(...punkter.map((q) => q[2])); if (maks < .25) return;
  const oev = () => { punkter.forEach(([a, b, h], i) => { const y = b - h - (h > .8 ? korn(i) * .7 : 0); if (!i) x.moveTo(a, b); x.lineTo(a, y); }); };
  x.save(); x.beginPath(); oev(); for (let i = punkter.length - 1; i >= 0; i--) x.lineTo(punkter[i][0], punkter[i][1] + (udhaeng ? udhaeng * korn(i + 7) * Math.min(1, punkter[i][2] / 2) : 0)); x.closePath();
  const y0 = Math.min(...punkter.map((q) => q[1] - q[2])), y1 = Math.max(...punkter.map((q) => q[1])) + udhaeng, g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, "#ffffff"); g.addColorStop(.5, "#f8fafd"); g.addColorStop(1, "#d3ddeb");
  x.shadowColor = `rgba(${SKYGGE}, .62)`; x.shadowBlur = 3; x.shadowOffsetY = .4; x.fillStyle = g; x.fill(); x.shadowColor = "transparent"; x.clip();
  // Korn: små blå skygger nederst og lyse punkter øverst
  punkter.forEach(([a, b, h], i) => { if (h < 1.4) return; const k = korn(i * 3 + 1), l = korn(i * 5 + 2); x.fillStyle = `rgba(${SKYGGE}, ${.1 + k * .2})`; x.fillRect(a + k, b - h * (.12 + l * .5), .9, .9); if (l > .6) { x.fillStyle = "#fff"; x.fillRect(a + l, b - h * (.4 + k * .45), 1, 1); } });
  x.restore();
}
/** En færdig strimmel sne som billede: til knappen, bundbjælken på mobil og sidefoden (bruges af styles/hoejtid.css) */
export function strimmelBillede(b, h, { ender = true, fyld = .9 } = {}) {
  const s = 2, c = document.createElement("canvas"); c.width = b * s; c.height = h * s; const x = c.getContext("2d"); x.scale(s, s); const w = boelger(), k = Array.from({ length: 997 }, Math.random), p = [];
  // Uden ender kan strimlen gentages: de sidste 12 % glider over i begyndelsen
  const hoej = (a) => { const v = w(a / 40); if (ender) return v; const u = Math.max(0, (a / b - .88) / .12); return v * (1 - u) + w((a - b) / 40) * u; };
  for (let a = 0; a <= b; a += 1) { const e = ender ? Math.min(1, a / 7, (b - a) / 7) : 1; p.push([a, h - 2.5, (h - 5) * fyld * (.55 + .45 * hoej(a)) * Math.sqrt(Math.max(0, e))]); }
  tegnSne(x, p, (i) => k[i % 997], 2); return `url(${c.toDataURL()})`;
}
