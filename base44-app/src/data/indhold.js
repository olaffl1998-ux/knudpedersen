/**
 * Indhold fra admin: besked øverst, medarbejdere, servicepriser, nyheder, kampagnebannere og historien.
 *
 * Rammen om siden kalder saetIndhold(), før noget vises, så server og browser viser det samme. Kun det, der er offentliggjort, sendes hertil.
 * Kampagner og historie findes også som fast kopi (kampagner.ts og history.ts), som gælder, hvis databasen ikke kan svare.
 * Mangler den engelske tekst, viser de engelske sider den danske.
 */
import { saetTider } from "./hours";
import { HISTORY } from "./history";
import { KAMPAGNER } from "./kampagner";
let nu = null;
export function saetIndhold(d) {
    if (!d || d.v === nu?.v)
        return;
    nu = d;
    saetTider(d.tider);
}
const s = (v) => (v === null || v === undefined ? "" : String(v));
const sprog = (r, felt, en) => (en && s(r[`${felt}_en`])) || s(r[`${felt}_da`]);
/** Billeder fra admin ligger i billedlageret, og de gamle ligger i public/billeder */
const billede = (v) => (s(v).startsWith("lager/") ? `${nu?.b ?? ""}/storage/v1/object/public/produkter/${s(v)}` : s(v));
/** Bannere fylder hele skærmen og bruger den store udgave, når billedet er mindst 1.600 px bredt */
const stort = (v) => (Number(s(v).match(/_m_(\d+)\./)?.[1]) >= 1600 ? billede(s(v).replace("_m_", "_z_")) : billede(v));
const liste = (t) => nu?.l?.[t] ?? [];
/** Højtidstemaet, der er valgt i admin, og hvilke af dets effekter der er slået til eller fra */
export const hoejtid = () => ({ valg: nu?.hoejtid ?? "fra", e: nu?.hoejtid_e ?? null });
export const topbesked = (en) => { const r = nu?.besked; return r ? { id: s(r.id), tekst: sprog(r, "tekst", en), dansk: en && !s(r.tekst_en) } : null; };
export const medarbejdere = (en) => liste("medarbejder").map((r) => ({ id: r.id, navn: s(r.navn), foto: billede(r.billede), rolle: sprog(r, "rolle", en), tekst: sprog(r, "tekst", en) }));
export const servicepriser = (en) => liste("servicepris").map((r) => ({ id: r.id, navn: sprog(r, "navn", en), note: sprog(r, "note", en), fra: Number(r.fra) }));
export const nyheder = (en) => liste("nyhed").map((r) => ({ id: r.id, titel: sprog(r, "titel", en), dato: s(r.dato), tekst: sprog(r, "tekst", en), billede: billede(r.billede), alt: sprog(r, "alt", en) }));
/** Menupunktet og linkene til Nyheder vises kun, når mindst én nyhed er offentliggjort */
export const harNyheder = () => liste("nyhed").length > 0;
export function kampagner(en) {
    const r = nu?.startet ? liste("kampagne") : KAMPAGNER.map((x, i) => ({ id: String(i), ...x }));
    return r.map((x) => {
        const href = (en && s(x.link_en)) || s(x.link), stor = stort(x.billede);
        return { brand: s(x.maerke), title: sprog(x, "titel", en), href, desktop: stor, mobile: billede(x.mobil) || stor, ...(/^https:/.test(href) ? { external: true } : {}) };
    });
}
/** Tidslinjen på forsiden og historien på "Om os". Det ældste kapitel er indledningen på "Om os" */
export function historie() {
    if (!nu?.startet || !liste("historie").length)
        return HISTORY;
    return liste("historie").map((r) => {
        const t = (en) => ({ title: sprog(r, "titel", en), short: sprog(r, "kort", en) || sprog(r, "tekst", en), text: sprog(r, "tekst", en) });
        return { id: r.id, year: s(r.aar), da: t(false), en: t(true), ...(r.billede ? { img: billede(r.billede), alt: { da: s(r.alt_da), en: sprog(r, "alt", true) } } : {}) };
    });
}
/** Den faste kopi, som serveren lægger i databasen én gang, så kampagner og historie kan rettes i admin */
export const fastIndhold = () => ({
    kampagne: KAMPAGNER,
    historie: HISTORY.map((c) => ({ aar: c.year, titel_da: c.da.title, titel_en: c.en.title, kort_da: c.da.short, kort_en: c.en.short, tekst_da: c.da.text, tekst_en: c.en.text, billede: c.img ?? null, alt_da: c.alt?.da ?? null, alt_en: c.alt?.en ?? null })),
});
