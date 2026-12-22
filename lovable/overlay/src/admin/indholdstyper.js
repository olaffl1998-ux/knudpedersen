import { fmtDate } from "@/data/hours";
import { idag } from "./navne";

/** Det indhold, der kan rettes i admin, og felterne i hver formular. Reglerne kontrolleres igen i databasen (07-indhold.sql) */
export const TYPER = {
  besked: {
    navn: "Besked øverst", en: "beskeden", ny: "Ny besked", omraade: "topbesked",
    om: "En kort besked øverst på alle sider, fx \"Julelukket 24.–26. december\". Den forsvinder selv efter slutdatoen, og der kan kun vises én ad gangen. Den vises ikke på Rolex-siderne.",
    felter: [["tekst_da", "Besked på dansk", { maks: 160 }], ["tekst_en", "Besked på engelsk", { maks: 160 }], ["start", "Vises fra og med", { type: "date", halv: true }], ["slut", "Vises til og med", { type: "date", halv: true }]],
  },
  medarbejder: {
    navn: "Medarbejdere", en: "medarbejderen", ny: "Tilføj medarbejder", omraade: "medarbejdere", raekke: true,
    om: "Vises på \"Om os\", når mindst én medarbejder er offentliggjort. Spørg medarbejderen, før du lægger navn og foto op.",
    felter: [["navn", "Navn", { maks: 160 }], ["rolle_da", "Rolle på dansk", { maks: 160, halv: true, hjaelp: "Fx Urmager." }], ["rolle_en", "Rolle på engelsk", { maks: 160, halv: true }], ["billede", "Foto", { type: "billede", hjaelp: "Højformat er bedst." }], ["tekst_da", "Kort tekst på dansk", { lang: 3, maks: 600 }], ["tekst_en", "Kort tekst på engelsk", { lang: 3, maks: 600 }]],
  },
  servicepris: {
    navn: "Servicepriser", en: "prisen", ny: "Tilføj servicepris", omraade: "servicepriser", raekke: true,
    om: "\"Fra\"-priser på servicesiden, fx batteriskift. Afsnittet vises, når mindst én pris er offentliggjort.",
    felter: [["navn_da", "Ydelse på dansk", { maks: 160, halv: true }], ["navn_en", "Ydelse på engelsk", { maks: 160, halv: true }], ["fra", "Pris fra (kr.)", { tal: true, maks: 6, halv: true, hjaelp: "Helt tal uden punktum." }], ["note_da", "Note på dansk (valgfrit)", { maks: 160, hjaelp: "Fx inkl. ny pakning." }], ["note_en", "Note på engelsk (valgfrit)", { maks: 160 }]],
  },
  nyhed: {
    navn: "Nyheder", en: "nyheden", ny: "Skriv nyhed", omraade: "nyheder",
    om: "Menupunktet Nyheder vises på hjemmesiden, når mindst én nyhed er offentliggjort. Nyheder om Rolex kan ikke lægges op her.",
    felter: [["titel_da", "Overskrift på dansk", { maks: 160 }], ["titel_en", "Overskrift på engelsk", { maks: 160 }], ["dato", "Dato", { type: "date", halv: true, hjaelp: "En dato i fremtiden: nyheden vises først den dag." }], ["billede", "Billede (valgfrit)", { type: "billede", hjaelp: "Vises uden at blive beskåret." }], ["alt_da", "Hvad viser billedet? (dansk)", { maks: 160, halv: true, hjaelp: "Læses op for blinde." }], ["alt_en", "Hvad viser billedet? (engelsk)", { maks: 160, halv: true }], ["tekst_da", "Tekst på dansk", { lang: 8, maks: 5000, hjaelp: "En tom linje giver et nyt afsnit." }], ["tekst_en", "Tekst på engelsk", { lang: 8, maks: 5000 }]],
  },
  kampagne: {
    navn: "Kampagnebannere", en: "kampagnen", ny: "Tilføj kampagne", omraade: "kampagner", raekke: true,
    om: "Mærkernes kampagnebilleder på forsiden, under Rolex-banneret. Brug kun billeder, mærket har givet jer lov til at bruge. Rolex kan ikke lægges ind her.",
    felter: [["maerke", "Mærke", { maks: 160, halv: true }], ["slut", "Vises til og med (valgfrit)", { type: "date", halv: true, hjaelp: "Banneret forsvinder selv bagefter." }], ["titel_da", "Tekst på dansk", { maks: 160, halv: true }], ["titel_en", "Tekst på engelsk", { maks: 160, halv: true }], ["link", "Link", { maks: 400, hjaelp: "En side på hjemmesiden, fx /maerker/tudor, eller en hel adresse med https://" }], ["link_en", "Link på de engelske sider (valgfrit)", { maks: 400, hjaelp: "Fx /en/watches/tudor" }], ["billede", "Billede til computer", { type: "billede", hjaelp: "Bedst i 2400 x 880 px." }], ["mobil", "Billede til mobil (valgfrit)", { type: "billede", hjaelp: "Bedst i 640 x 640 px." }]],
  },
  historie: {
    navn: "Historien", en: "kapitlet", ny: "Tilføj kapitel", omraade: null,
    om: "Tidslinjen på forsiden og historien på \"Om os\". Kapitlerne står efter årstal, og det ældste er indledningen på \"Om os\". Kun CEO og Digital Arkitekt kan rette her.",
    felter: [["aar", "Årstal", { tal: true, maks: 4, halv: true }], ["titel_da", "Overskrift på dansk", { maks: 160 }], ["titel_en", "Overskrift på engelsk", { maks: 160 }], ["kort_da", "Kort tekst til forsiden (dansk)", { lang: 2, maks: 400 }], ["kort_en", "Kort tekst til forsiden (engelsk)", { lang: 2, maks: 400 }], ["tekst_da", "Hele teksten på dansk", { lang: 6, maks: 5000 }], ["tekst_en", "Hele teksten på engelsk", { lang: 6, maks: 5000 }], ["billede", "Billede (valgfrit)", { type: "billede", hjaelp: "" }], ["alt_da", "Hvad viser billedet? (dansk)", { maks: 160, halv: true }], ["alt_en", "Hvad viser billedet? (engelsk)", { maks: 160, halv: true }]],
  },
};
/** Navnet i listen */
export const titel = (type, d) => ({ medarbejder: d.navn, servicepris: d.navn_da, nyhed: d.titel_da, kampagne: [d.maerke, d.titel_da].filter(Boolean).join(": "), besked: d.tekst_da, historie: [d.aar, d.titel_da].filter(Boolean).join(" ") })[type] || "Uden navn";
/** Danske felter, der er udfyldt, uden at det engelske er det */
export const manglerEngelsk = (type, d) => TYPER[type].felter.filter(([k]) => k.endsWith("_da") && String(d[k] ?? "").trim() && !String(d[`${k.slice(0, -3)}_en`] ?? "").trim() && !(k === "alt_da" && !d.billede)).map(([, l]) => l.replace(/ (på dansk|\(dansk\)|\(valgfrit\))/g, "").toLowerCase());
const kort = (d) => fmtDate(d, false, { cap: false }).replace(/^\S+ /, "");
/** Hvad ser kunderne lige nu? [tekst, farve] */
export function status(type, r) {
  const o = r.offentlig, i = idag();
  if (!o) return ["Kladde", "x"];
  const rettet = JSON.stringify(o) !== JSON.stringify(r.kladde) ? ", med rettelser der ikke er vist" : "";
  if (o.slut && o.slut < i) return [`Udløb ${kort(o.slut)}${rettet}`, "x"];
  if (type === "besked" && o.start > i) return [`Vises fra ${kort(o.start)}${rettet}`, "ny"];
  if (type === "nyhed" && o.dato > i) return [`Vises fra ${kort(o.dato)}${rettet}`, "ny"];
  return [`Vises på siden${rettet}`, rettet ? "ny" : "ok"];
}
