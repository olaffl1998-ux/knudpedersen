import { T, rnd } from "./figurer";
/**
 * Sne, der ligner sne: bløde klumper af fnug i tre afstande.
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
  { andel: .40, v: [38, 62], sving: 14, a: [.8, 1], lav: () => Array.from({ length: 9 }, (_, i) => snefnug(1.7 + i * .2, 0)) },
  { andel: .08, v: [84, 124], sving: 24, a: [.5, .75], lav: () => Array.from({ length: 4 }, (_, i) => snefnug(5 + i * 1.3, 1)) },
];
