/**
 * Ændringer fra admin oven på varerne i sidens tekstfiler.
 *
 * Tekstfilerne (*.raw.ts) er den faste kopi fra flytningen til databasen og er reserve, hvis databasen ikke kan svare.
 * Serveren sender kun forskellen: rettede felter, nye varer og skjulte varer. Filen må ikke hente varerne selv,
 * for den bruges af rammen om alle sider.
 */
export type Billede = { src: string; da?: string; en?: string };
export type Kategori = "ur" | "smykke" | "pen" | "tilbehoer";
export type Status = "I butikken" | "Kan skaffes" | "Spørg butikken" | "Udgået";
/** En vare, som den står i databasen (kp_produkter) */
export type Raekke = {
  noegle: string; slug: string; kategori: Kategori; maerke: string; navn: string; navn_en?: string | null; ref: string; pris?: number | null;
  stoerrelse?: string | null; materiale?: string | null; urvaerk?: string | null; vandtaethed?: string | null; leveres_paa?: string | null; kollektion?: string | null; skive?: string | null; type?: string | null;
  tekst_da?: string | null; tekst_en?: string | null; billeder?: Billede[]; status?: Status | null; gl_id?: string | null;
};
/** Fælles for alle varer: det, der kun findes, når det er skrevet i admin */
export type Ekstra = { status?: Status; tekst?: { da?: string; en?: string }; billeder?: Billede[] };
export type Forskel = { v: string; b: string; r: Record<string, Partial<Raekke>>; n: Raekke[]; s: string[]; f: string | null };

let nu: Forskel | null = null;
const brugere = new Set<(f: Forskel) => void>();
/** Kaldes af rammen om siden, før noget vises */
export function saetKatalog(f: Forskel | null | undefined) {
  if (!f || f.v === nu?.v) return;
  nu = f;
  brugere.forEach((b) => b(f));
}
export const katalogUdgave = () => nu?.v ?? "";
/** Varen, der er valgt til "I fokus" på forsiden */
export const iFokus = () => nu?.f ?? null;

/** Billeder fra admin ligger i billedlageret. Billeder fra den gamle webshop ligger i public/billeder */
const adresse = (src: string, base: string) => (src.startsWith("lager/") ? `${base}/storage/v1/object/public/produkter/${src}` : src);

export function ekstra(r: Raekke, base: string): Ekstra & { image?: string } {
  const b = (r.billeder ?? []).map((x) => ({ ...x, src: adresse(x.src, base) }));
  const x: Ekstra & { image?: string } = { image: b[0]?.src };
  if (b.length > 1 || b[0]?.da || b[0]?.en) x.billeder = b;
  if (r.status && r.status !== "Spørg butikken") x.status = r.status;
  if (r.tekst_da || r.tekst_en) x.tekst = { ...(r.tekst_da ? { da: r.tekst_da } : {}), ...(r.tekst_en ? { en: r.tekst_en } : {}) };
  return x;
}
/** Holder en liste af varer opdateret. Listen ændres på stedet, så alle sider ser det samme */
export function foelgKatalog<T>(liste: T[], hoererTil: (k: Kategori) => boolean, til: (v: T, i: number) => Raekke, fra: (r: Raekke, base: string) => T) {
  const fast = [...liste];
  const raekker = () => fast.map(til);
  const brug = (f: Forskel) => {
    const skjult = new Set(f.s), ud: T[] = [];
    fast.forEach((v, i) => { const r = til(v, i); if (skjult.has(r.noegle)) return; const d = f.r[r.noegle]; ud.push(d ? fra({ ...r, ...d }, f.b) : v); });
    for (const r of f.n) if (hoererTil(r.kategori)) ud.push(fra(r, f.b));
    liste.splice(0, liste.length, ...ud);
  };
  brugere.add(brug);
  if (nu) brug(nu);
  return raekker;
}
