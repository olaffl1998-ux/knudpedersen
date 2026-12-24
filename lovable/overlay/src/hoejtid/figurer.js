/** Små figurer, der tegnes én gang på forhånd, så hvert billede kun flytter dem */
export const T = Math.PI * 2;
export const rnd = (a, b) => a + Math.random() * (b - a);
export const en = (l) => l[Math.floor(Math.random() * l.length)];
export const GULD = ["#b8955e", "#d6b46a", "#e8d3a0", "#8f6f3c"];

export function figur(b, h, tegn, skygge = "rgba(70, 55, 35, .5)") {
  const s = 2, luft = 4, c = document.createElement("canvas");
  c.width = (b + luft * 2) * s; c.height = (h + luft * 2) * s;
  const x = c.getContext("2d"); x.scale(s, s); x.translate(b / 2 + luft, h / 2 + luft);
  if (skygge) { x.shadowColor = skygge; x.shadowBlur = 3; x.shadowOffsetY = 1; }
  tegn(x); return { c, b: b + luft * 2, h: h + luft * 2 };
}
export const hjerte = (r, f) => figur(r * 2, r * 2, (x) => { x.fillStyle = f; x.beginPath(); x.moveTo(0, r * .9); x.bezierCurveTo(-r * 1.5, -r * .1, -r * .75, -r * 1.15, 0, -r * .4); x.bezierCurveTo(r * .75, -r * 1.15, r * 1.5, -r * .1, 0, r * .9); x.fill(); }, "rgba(70, 20, 20, .22)");
export const blad = (r, f) => figur(r * 1.3, r * 2, (x) => { x.fillStyle = f; x.beginPath(); x.moveTo(0, r); x.bezierCurveTo(-r, r * .2, -r * .6, -r, 0, -r * .8); x.bezierCurveTo(r * .6, -r, r, r * .2, 0, r); x.fill(); }, "rgba(80, 65, 20, .28)");
const aegform = (x, r) => { x.beginPath(); x.moveTo(0, -r); x.bezierCurveTo(r * .62, -r, r * .8, r * .1, r * .74, r * .36); x.bezierCurveTo(r * .62, r * 1.2, -r * .62, r * 1.2, -r * .74, r * .36); x.bezierCurveTo(-r * .8, r * .1, -r * .62, -r, 0, -r); };
export const guldaeg = (r) => figur(r * 1.6, r * 2, (x) => { const g = x.createRadialGradient(-r * .28, -r * .4, r * .06, 0, 0, r * 1.25); g.addColorStop(0, "#fff8e0"); g.addColorStop(.22, "#efd08a"); g.addColorStop(.62, "#c2913c"); g.addColorStop(1, "#7d5a22"); x.fillStyle = g; aegform(x, r); x.fill(); x.shadowColor = "transparent"; x.fillStyle = "rgba(255,255,255,.55)"; x.beginPath(); x.ellipse(-r * .26, -r * .42, r * .12, r * .24, .45, 0, T); x.fill(); }, "rgba(80, 60, 20, .4)");
export const strimmel = (f) => figur(4, 9, (x) => { x.fillStyle = f; x.fillRect(-1.6, -4.5, 3.2, 9); }, "rgba(70, 55, 35, .25)");
/** Et glimt med fire spidser */
export const glimt = (r, f = "#fff") => figur(r * 2, r * 2, (x) => { x.fillStyle = f; x.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * T, l = i % 2 ? r * .16 : r; x[i ? "lineTo" : "moveTo"](Math.sin(a) * l, -Math.cos(a) * l); } x.fill(); }, "rgba(120, 150, 190, .6)");
export const stoev = (r, f) => figur(r * 2, r * 2, (x) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, f); g.addColorStop(1, `${f}00`); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, T); x.fill(); }, null);
