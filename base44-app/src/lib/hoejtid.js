/** Højtiderne og deres datoer. Bruges både af hjemmesiden og af siden i admin */
const iso = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
/** Påskedag (den gregorianske kalender) */
function paaskedag(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    return [Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1];
}
const PERIODER = {
    jul: (y) => [iso(y, 12, 1), iso(y, 12, 26)],
    nytaar: (y) => [iso(y, 12, 30), iso(y + 1, 1, 1)],
    valentin: (y) => [iso(y, 2, 8), iso(y, 2, 14)],
    paaske: (y) => { const [m, d] = paaskedag(y); return [iso(y, m, d - 7), iso(y, m, d + 1)]; }, // palmesøndag til 2. påskedag
};
export const HOEJTIDER = Object.keys(PERIODER);
export const idag = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Copenhagen" }).format(new Date());
/** Den periode, der er i gang, ellers den næste */
export function periode(type, dag = idag()) {
    const y = +dag.slice(0, 4);
    return [y - 1, y, y + 1].map(PERIODER[type]).find(([, til]) => til >= dag);
}
/** Hvilken effekt skal vises i dag? null = ingen */
export function effekt(valg, dag = idag()) {
    if (HOEJTIDER.includes(valg))
        return valg;
    return valg === "auto" ? HOEJTIDER.find((t) => periode(t, dag)[0] <= dag) ?? null : null;
}
export const STANDARD = { lag: true, fej: true, frost: true, lys: true, guldstoev: true, fyrvaerkeri: true, nedtaelling: true, grene: true, aeg: false };
export const TIL_TEMA = { jul: ["lag", "fej", "frost", "lys"], nytaar: ["guldstoev", "fyrvaerkeri", "nedtaelling"], valentin: [], paaske: ["grene", "aeg"] };
export const effekter = (e) => ({ ...STANDARD, ...e });
/** Næste nytår i dansk tid (midnat er kl. 23 i UTC). Null, når der er mere end en måned til */
export function nytaarOm(nu = Date.now()) {
    const y = +idag().slice(0, 4), ms = Date.UTC(y, 11, 31, 23) - nu;
    return ms > 0 && ms <= 31 * 864e5 ? ms : null;
}
