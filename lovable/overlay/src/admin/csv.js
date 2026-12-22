import { KATEGORIER } from "./navne";

/** Kolonnerne i filen. De sidste er kun til oplysning og læses ikke ved import */
const KOLONNER = [
  ["id", "Id"], ["kategori", "Kategori"], ["maerke", "Mærke"], ["navn", "Model"], ["navn_en", "Model (engelsk)"], ["ref", "Reference"], ["pris", "Pris"], ["stoerrelse", "Størrelse"], ["materiale", "Materiale"], ["urvaerk", "Urværk"],
  ["vandtaethed", "Vandtæthed"], ["leveres_paa", "Leveres på"], ["kollektion", "Kollektion"], ["skive", "Skive"], ["type", "Type"], ["tekst_da", "Beskrivelse (dansk)"], ["tekst_en", "Beskrivelse (engelsk)"], ["status", "Status"], ["synlighed", "Synlighed"],
];
const OPLYSNING = [["antal_billeder", "Antal billeder"], ["gennemgaaet", "Sidst gennemgået"]];
const POF = "Pris på forespørgsel";

// Tekst, der begynder med = + - eller @, kan køre som en formel i Excel og får derfor en apostrof foran
const celle = (v) => `"${String(v ?? "").replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""')}"`;
export const linje = (l) => l.map(celle).join(";");
export function tilCsv(produkter) {
  const alle = [...KOLONNER, ...OPLYSNING];
  const v = (p, k) => (k === "id" ? p.noegle : k === "kategori" ? KATEGORIER.find((x) => x[0] === p.kategori)?.[1] : k === "maerke" ? p.maerkenavn : k === "pris" ? ("pris" in p ? p.pris ?? POF : "") : k === "antal_billeder" ? p.billeder.length : k === "gennemgaaet" ? (p.gennemgaaet || "").slice(0, 10) : p[k]);
  return "\ufeff" + [linje(alle.map((k) => k[1])), ...produkter.map((p) => linje(alle.map(([k]) => v(p, k))))].join("\r\n");
}
export const skabelon = () => "\ufeff" + linje(KOLONNER.map((k) => k[1])) + "\r\n";

/** Læser en CSV-fil: semikolon, komma eller tabulator, med eller uden anførselstegn og linjeskift i felterne */
export function laesCsv(t) {
  const s = t.replace(/^\ufeff/, "");
  const foerste = s.slice(0, (s.indexOf("\n") + 1 || s.length + 1) - 1);
  const sep = [";", "\t", ","].map((x) => [x, foerste.split(x).length]).sort((a, b) => b[1] - a[1])[0][0];
  const ud = []; let r = [], c = "", iq = false, nr = 1, start = 1;
  const slutLinje = () => { r.push(c); if (r.some((x) => x.trim())) ud.push({ linje: start, celler: r }); r = []; c = ""; start = nr; };
  for (let i = 0; i < s.length; i++) {
    const x = s[i];
    if (x === "\n") nr++;
    if (iq) { if (x === '"') { if (s[i + 1] === '"') { c += '"'; i++; } else iq = false; } else c += x; }
    else if (x === '"' && !c.trim()) { iq = true; c = ""; }
    else if (x === sep) { r.push(c); c = ""; }
    else if (x === "\n") slutLinje();
    else if (x !== "\r") c += x;
  }
  if (c || r.length) slutLinje();
  return ud;
}
const norm = (x) => x.trim().toLowerCase().replace(/\s+/g, " ");

/** Gør filens linjer klar til databasen. Tom celle = ingen ændring, "-" = tøm feltet. Fejl står på den linje, de hører til */
export function tilImport(raekker, maerker) {
  if (!raekker.length) return { fejl: "Filen er tom." };
  const alle = [...KOLONNER, ...OPLYSNING];
  const hoved = raekker[0].celler.map((h) => (h.trim() ? alle.find(([k, n]) => norm(n) === norm(h) || k === norm(h))?.[0] ?? null : ""));
  const ukendte = raekker[0].celler.filter((h, i) => hoved[i] === null);
  if (ukendte.length) return { fejl: `Filen har kolonner, som ikke kendes: ${ukendte.slice(0, 5).join(", ")}. Brug overskrifterne fra skabelonen.` };
  const kendte = hoved.filter(Boolean);
  if (!kendte.some((k) => k === "id" || k === "ref" || k === "navn")) return { fejl: "Filen skal have mindst én af kolonnerne Id, Reference eller Model." };
  if (new Set(kendte).size !== kendte.length) return { fejl: "Den samme kolonne står to gange i filen." };
  if (raekker.length < 2) return { fejl: "Filen har ingen produkter under overskrifterne." };
  if (raekker.length > 5001) return { fejl: "Filen har over 5.000 linjer. Del den i to." };
  const set = new Map();
  const linjer = raekker.slice(1).map(({ linje: nr, celler }) => {
    const data = {}; let id = null; const fejl = [];
    celler.forEach((raa, i) => {
      const k = hoved[i];
      if (k === undefined && raa.trim()) fejl.push("Linjen har flere felter end overskrifterne");
      if (!k || OPLYSNING.some((o) => o[0] === k)) return;
      const v = raa.trim().replace(/^'(?=[=+\-@])/, "");
      if (!v) return;
      if (k === "id") id = v;
      else if (v === "-") data[k] = null;
      else if (k === "pris") {
        const n = v.replace(/\s|kr\.?|,-$/gi, "").replace(/,00$/, "");
        if (norm(v) === norm(POF)) data.pris = null;
        else if (/^\d+$/.test(n) || /^\d{1,3}(\.\d{3})+$/.test(n)) data.pris = Number(n.replace(/\./g, ""));
        else fejl.push(`Prisen "${v.slice(0, 30)}" kan ikke læses. Skriv et helt tal, fx 24500, eller "${POF}"`);
      } else if (k === "kategori") { const x = KATEGORIER.find(([a, b]) => norm(b) === norm(v) || a === norm(v)); if (x) data.kategori = x[0]; else fejl.push(`Kategorien "${v.slice(0, 30)}" findes ikke`); }
      else data[k] = v;
    });
    if (data.maerke) {
      const m = maerker.filter((x) => (norm(x.navn) === norm(data.maerke) || x.slug === norm(data.maerke)) && (!data.kategori || x.kategori === data.kategori));
      if (!m.length) fejl.push(/rolex/i.test(data.maerke) ? "Rolex er låst og kan ikke importeres" : `Mærket "${String(data.maerke).slice(0, 40)}" findes ikke${data.kategori ? " i den kategori" : ""}`); else data.maerke = m[0].slug;
    }
    const n = id || (data.ref && data.maerke ? `${data.maerke}|${norm(data.ref)}` : null);
    if (n) { if (set.has(n)) fejl.push(`Produktet står også på linje ${set.get(n)}`); else set.set(n, nr); }
    return { linje: nr, id, data, navn: [data.navn, data.ref].filter(Boolean).join(" ") || id || "", fejl: fejl.join(". ") || undefined };
  });
  return { linjer };
}
/** Dansk Excel gemmer nogle gange med en ældre tegnkodning end UTF-8 */
export async function laesFil(fil) {
  const b = await fil.arrayBuffer();
  try { return new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { return new TextDecoder("windows-1252").decode(b); }
}
export function hentNed(navn, csv) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = navn; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
