import { T, rnd } from "./figurer";
/** Påskegræs med bellis og æg langs sidefodens kant. Kan gentages vandret (bruges af styles/hoejtid.css) */
export const GRAES_B = 760, GRAES_H = 40;
const FARVER = [["#7d9a55", "#a9c07c"], ["#6b8a4a", "#93ad68"], ["#8fa866", "#c0d094"], ["#5f7d44", "#86a160"]];
export function graesBillede() {
  const s = 2, B = GRAES_B, H = GRAES_H, c = document.createElement("canvas"); c.width = B * s; c.height = H * s; const x = c.getContext("2d"); x.scale(s, s); x.lineCap = "round";
  // Det, der når ud over den ene side, tegnes også ind fra den anden
  const rundt = (a, r, f) => { for (const k of a < r ? [0, B] : a > B - r ? [0, -B] : [0]) { x.save(); x.translate(a + k, H); f(); x.restore(); } };
  const straa = (a, h, haeld, bredde, [m, l]) => rundt(a, 20, () => { const g = x.createLinearGradient(0, 0, 0, -h); g.addColorStop(0, m); g.addColorStop(1, l); x.fillStyle = g; x.beginPath(); x.moveTo(-bredde / 2, 1); x.quadraticCurveTo(haeld * .2 - bredde / 2, -h * .6, haeld, -h); x.quadraticCurveTo(haeld * .2 + bredde / 2, -h * .55, bredde / 2, 1); x.fill(); });
  const tot = Array.from({ length: 9 }, () => rnd(0, B)), tyk = (a) => Math.max(...tot.map((t) => { const d = Math.min(Math.abs(a - t), B - Math.abs(a - t)); return Math.exp(-((d / 46) ** 2)); }));
  const straaene = (n, h0, h1) => { for (let i = 0; i < n; i++) { const a = rnd(0, B), k = .4 + .6 * tyk(a); straa(a, rnd(h0, h1) * k, rnd(-7, 7) * k, rnd(1, 1.9), FARVER[i % 4]); } };
  straaene(330, 9, 22);
  // Æg: rundet lys fra venstre, små pletter og skygge i græsset
  [["#f3e2b0", "#c8a24e"], ["#dbe6d0", "#93ab7c"], ["#f3d6cb", "#c98f80"], ["#efe9dc", "#b9a98c"], ["#d9e3e8", "#8fa6b1"]].forEach(([l, m], i) => {
    const a = (i + rnd(.25, .75)) * (B / 5), r = rnd(6.4, 7.8), v = rnd(-.5, .5), pl = Array.from({ length: 22 }, () => [rnd(-r, r), rnd(-r * 1.3, r * 1.2), rnd(.2, .65)]);
    rundt(a, 20, () => {
      x.fillStyle = "rgba(50, 60, 30, .2)"; x.beginPath(); x.ellipse(1, -1.5, r * 1.15, 2.6, 0, 0, T); x.fill(); x.translate(0, -r * 1.05); x.rotate(v);
      const g = x.createRadialGradient(-r * .35, -r * .5, r * .1, 0, 0, r * 1.45); g.addColorStop(0, "#fff"); g.addColorStop(.28, l); g.addColorStop(1, m); x.fillStyle = g; x.beginPath(); x.moveTo(0, -r * 1.36); x.bezierCurveTo(r * .72, -r * 1.36, r * 1.02, -r * .2, r, r * .2); x.bezierCurveTo(r * .96, r * 1.32, -r * .96, r * 1.32, -r, r * .2); x.bezierCurveTo(-r * 1.02, -r * .2, -r * .72, -r * 1.36, 0, -r * 1.36); x.fill(); x.clip(); x.fillStyle = m; x.globalAlpha = .55; pl.forEach(([q, w, z]) => { x.beginPath(); x.arc(q, w, z, 0, T); x.fill(); });
    });
  });
  // Bellis
  for (let i = 0; i < 9; i++) { const a = rnd(0, B), h = rnd(15, 26), v = rnd(-3, 3), r = rnd(3, 4.2), d = rnd(0, 1); rundt(a, 20, () => { x.strokeStyle = "#7d9a55"; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(0, -h * .6, v, -h); x.stroke(); x.translate(v, -h); x.scale(1, .72); x.shadowColor = "rgba(80, 70, 50, .55)"; x.shadowBlur = 2; x.fillStyle = "#fffdf8"; x.beginPath(); for (let k = 0; k < 13; k++) { const w = d + (k * T) / 13; x.moveTo(0, 0); x.ellipse(Math.cos(w) * r * .6, Math.sin(w) * r * .6, r * .46, r * .17, w, 0, T); } x.fill(); x.shadowColor = "transparent"; const g = x.createRadialGradient(-.4, -.5, 0, 0, 0, r * .36); g.addColorStop(0, "#f8d865"); g.addColorStop(1, "#d79a22"); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r * .36, 0, T); x.fill(); }); }
  straaene(170, 5, 12); // foran æggene
  return `url(${c.toDataURL()})`;
}
