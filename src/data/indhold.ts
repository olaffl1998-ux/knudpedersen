/**
 * Indhold fra admin: besked øverst, medarbejdere, servicepriser, nyheder, kampagnebannere og historien.
 *
 * Rammen om siden kalder saetIndhold(), før noget vises, så server og browser viser det samme. Kun det, der er offentliggjort, sendes hertil.
 * Kampagner og historie findes også som fast kopi (kampagner.ts og history.ts), som gælder, hvis databasen ikke kan svare.
 * Mangler den engelske tekst, viser de engelske sider den danske.
 */
import { saetTider, type Tider } from "./hours";
import { HISTORY, type Chapter } from "./history";
import type { Effekt } from "@/lib/hoejtid";
import { KAMPAGNER } from "./kampagner";

type R = { id: string } & Record<string, string | number | null | undefined>;
export type Indhold = { v: string; b: string; startet?: boolean; tider?: Tider | null; besked?: R | null; hoejtid?: string; hoejtid_e?: Partial<Record<Effekt, boolean>> | null; l?: Record<string, R[] | undefined> };
export type Medarbejder = { id: string; navn: string; foto: string; rolle: string; tekst: string };
export type ServicePris = { id: string; navn: string; note: string; fra: number };
export type Nyhed = { id: string; titel: string; dato: string; tekst: string; billede: string; alt: string };
export type Slide = { brand: string; title: string; href: string; desktop: string; mobile: string; external?: boolean };

let nu: Indhold | null = null;
export function saetIndhold(d: Indhold | null | undefined) {
  if (!d || d.v === nu?.v) return;
  nu = d;
  saetTider(d.tider);
}
const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const sprog = (r: R, felt: string, en: boolean) => (en && s(r[`${felt}_en`])) || s(r[`${felt}_da`]);
/** Billeder fra admin ligger i billedlageret, og de gamle ligger i public/billeder */
const billede = (v: unknown) => (s(v).startsWith("lager/") ? `${nu?.b ?? ""}/storage/v1/object/public/produkter/${s(v)}` : s(v));
/** Bannere fylder hele skærmen og bruger den store udgave, når billedet er mindst 1.600 px bredt */
const stort = (v: unknown) => (Number(s(v).match(/_m_(\d+)\./)?.[1]) >= 1600 ? billede(s(v).replace("_m_", "_z_")) : billede(v));
const liste = (t: string) => nu?.l?.[t] ?? [];

/** Højtidstemaet, der er valgt i admin, og hvilke af dets effekter der er slået til eller fra */
export const hoejtid = () => ({ valg: nu?.hoejtid ?? "fra", e: nu?.hoejtid_e ?? null });

export const topbesked = (en: boolean) => { const r = nu?.besked; return r ? { id: s(r.id), tekst: sprog(r, "tekst", en), dansk: en && !s(r.tekst_en) } : null; };
export const medarbejdere = (en: boolean): Medarbejder[] => liste("medarbejder").map((r) => ({ id: r.id, navn: s(r.navn), foto: billede(r.billede), rolle: sprog(r, "rolle", en), tekst: sprog(r, "tekst", en) }));
export const servicepriser = (en: boolean): ServicePris[] => liste("servicepris").map((r) => ({ id: r.id, navn: sprog(r, "navn", en), note: sprog(r, "note", en), fra: Number(r.fra) }));
export const nyheder = (en: boolean): Nyhed[] => liste("nyhed").map((r) => ({ id: r.id, titel: sprog(r, "titel", en), dato: s(r.dato), tekst: sprog(r, "tekst", en), billede: billede(r.billede), alt: sprog(r, "alt", en) }));
/** Menupunktet og linkene til Nyheder vises kun, når mindst én nyhed er offentliggjort */
export const harNyheder = () => liste("nyhed").length > 0;

export function kampagner(en: boolean): Slide[] {
  const r: R[] = nu?.startet ? liste("kampagne") : KAMPAGNER.map((x, i) => ({ id: String(i), ...x }));
  return r.map((x) => {
    const href = (en && s(x.link_en)) || s(x.link), stor = stort(x.billede);
    return { brand: s(x.maerke), title: sprog(x, "titel", en), href, desktop: stor, mobile: billede(x.mobil) || stor, ...(/^https:/.test(href) ? { external: true } : {}) };
  });
}
/** Tidslinjen på forsiden og historien på "Om os". Det ældste kapitel er indledningen på "Om os" */
export function historie(): Chapter[] {
  if (!nu?.startet || !liste("historie").length) return HISTORY;
  return liste("historie").map((r) => {
    const t = (en: boolean) => ({ title: sprog(r, "titel", en), short: sprog(r, "kort", en) || sprog(r, "tekst", en), text: sprog(r, "tekst", en) });
    return { id: r.id, year: s(r.aar), da: t(false), en: t(true), ...(r.billede ? { img: billede(r.billede), alt: { da: s(r.alt_da), en: sprog(r, "alt", true) } } : {}) };
  });
}

/** Den faste kopi, som serveren lægger i databasen én gang, så kampagner og historie kan rettes i admin */
export const fastIndhold = () => ({
  kampagne: KAMPAGNER,
  historie: HISTORY.map((c) => ({ aar: c.year, titel_da: c.da.title, titel_en: c.en.title, kort_da: c.da.short, kort_en: c.en.short, tekst_da: c.da.text, tekst_en: c.en.text, billede: c.img ?? null, alt_da: c.alt?.da ?? null, alt_en: c.alt?.en ?? null })),
});
