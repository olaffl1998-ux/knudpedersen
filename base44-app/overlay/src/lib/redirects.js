import { MARC_HARIT_LIVE } from "@/lib/site";
import { pieces } from "@/data/jewellery";
import { models } from "@/data/catalog";
import { pens, PENS_DA } from "@/data/pens";
import { rolexAccessories, rolexCollections, rolexModels } from "@/data/rolex";

/** 301-omdirigeringer fra den gamle ScanNet-webshop, så placeringer i Google bevares */
const shopBrand = {
  "20-rolex": "/rolex/discover", "21-tudor": "/maerker/tudor", "17-glashutte-original": "/maerker/glashutte-original",
  "24-chopard-watches--jewellery": "/maerker/chopard", "10-breitling": "/maerker/breitling", "8-omega": "/maerker/omega",
  "42-grand-seiko": "/maerker/grand-seiko", "11-tag-heuer": "/maerker/tag-heuer", "12-longines": "/maerker/longines",
  "26-baume--mercier": "/maerker/baume-mercier", "38-oris": "/maerker/oris", "39-doxa": "/maerker/doxa",
  "14-montblanc-ure": "/maerker/montblanc", "15-montblanc-penne": PENS_DA, "16-montblanc-tilbehoer": PENS_DA,
  "22-chopard-ure": "/maerker/chopard", "23-chopard-smykker": "/smykker/chopard", "32-smykker": "/smykker", "36-odwyer": "/smykker",
  "43-ole-mathiesen-": "/maerker/ole-mathiesen",
  "25-gucci-watches": "/maerker/gucci", "25-gucci": "/maerker/gucci", "27-gucci-jewellery": "/smykker/gucci",
  "18-marselis-jewellery": "/smykker/marselis", "37-georg-jensen": "/smykker/georg-jensen",
};

const pages = {
  "/historie": "/om-os", "/rolex-kollektion": "/rolex/watches", "/rolex-ure-kollektioner": "/rolex/watches",
  "/nye-ure-2026": "/rolex/new-watches", "/rolex-urmageri": "/rolex/watchmaking", "/servicere-dit-rolex": "/rolex/servicing",
  "/rolex-service-procedure": "/rolex/servicing-procedure", "/rolex-serviceeftersyn-priser": "/rolex/servicing-prices",
  "/rolex-send-en-besked": "/rolex/contact-aarhus#besked", "/kontakt1": "/kontakt", "/kontakt-os": "/kontakt", "/nyheder": "/om-os",
  "/job-hos-knud-pedersen": "/om-os#job", "/cookies-og-privatlivspolitik": "/cookiepolitik", "/persondatapolitik": "/privatlivspolitik",
  "/bestilt-tid-i-butikken": "/book-tid", "/bestil-tid-service": "/book-tid?formaal=service", "/explore-tudor": "/maerker/tudor",
  "/chopard-history": "/maerker/chopard", "/ole-mathiesen": "/maerker/ole-mathiesen", "/marc-harit": MARC_HARIT_LIVE ? "/smykker/marc-harit" : "/smykker",
  "/oyster-story": "/rolex/world-of-rolex", "/rolex-accessories": "/rolex/accessories", "/shop": "/ure",
  "/vores-historie": "/om-os", "/vores-team": "/om-os", "/vores-showroom": "/om-os",
  "/ambassadors": "/maerker/tudor", "/chopard-identity": "/maerker/chopard", "/chopard-sustainability": "/maerker/chopard",
  // Kampagne- og kollektionssider om Rolex: sendes til den kollektion, de handler om
  "/udvalg-til-hojtiden": "/rolex/watches", "/rolex-verden": "/rolex/world-of-rolex",
  "/rolex-oyster-perpetual-41": "/rolex/oyster-perpetual", "/rolex-oyster-perpetual-36": "/rolex/oyster-perpetual", "/rolex-oyster-perpetual-28-34": "/rolex/oyster-perpetual",
  "/rolex-datejust-41": "/rolex/datejust", "/rolex-yacht-master-ii": "/rolex/yacht-master-ii",
  "/rolex-perpetual-padellone": "/rolex/padellone", "/rolex-kollektion-perpetual-padellone": "/rolex/padellone", "/rolex-kollektion-perpetual-padellonepadellone": "/rolex/padellone",
  "/rolex-accessories-submariner-date-bordurd-c909010ln-0001": "/rolex/accessories/submariner-date-bordur-c909010ln-0001",
  // Gamle nyheder: sendes til det mærke eller den kollektion, artiklen handler om
  "/nyheder/14-a-visionary-icon-of-racing": PENS_DA, "/nyheder/16-tag-heuer-aquaracer-professional-300": "/maerker/tag-heuer",
  "/nyheder/21-venturing-to-the-outer-limits": "/rolex/explorer", "/nyheder/22-a-voyage-into-the-world-of-rolex": "/rolex/world-of-rolex",
  "/nyheder/24-the-grand-seiko-evolution-9-collection-expands-into-sport": "/maerker/grand-seiko",
  "/nyheder/26-baume-amp-mercier-celebrates-the-shapes-of-love": "/maerker/baume-mercier",
  "/rolex/ure": "/rolex/watches", "/rolex/kontakt": "/rolex/contact-aarhus",
};
for (const c of rolexCollections) pages[`/rolex-kollektion-${c.slug}`] = `/rolex/${c.slug}`;
for (const m of rolexModels) pages[`/rolex-${m.slug}`] = `/rolex/${m.slug}`;
for (const a of rolexAccessories) pages[`/rolex-accessories-${a.slug}`] = `/rolex/accessories/${a.slug}`;

const byOldId = new Map();
for (const p of pieces) if (p.oldId) byOldId.set(String(p.oldId), `/smykker/${p.brand}/${p.slug}`);
for (const m of models) if (m.oldId) byOldId.set(String(m.oldId), `/ur/${m.brand}-${m.slug}`);

for (const p of pens) if (p.oldId) byOldId.set(String(p.oldId), `${PENS_DA}/${p.slug}`);

/** Rolex-modeller, der ikke længere er i kataloget: /rolex-<kollektion>-m123456-0001 sendes til kollektionen (længste navn først) */
const collectionSlugs = rolexCollections.map((c) => c.slug).sort((a, b) => b.length - a.length);

export function findRedirect(pathname) {
  let path = pathname || "/";
  try { path = decodeURI(path); } catch { /* ugyldig kodning: brug adressen, som den er */ }
  if (path.length > 1) path = path.replace(/\/+$/, "");
  if (Object.hasOwn(pages, path)) return pages[path];
  if (/^\/rolex-.+-m\d+[a-z]*-\d+$/.test(path)) {
    const slug = collectionSlugs.find((c) => path.startsWith(`/rolex-${c}-`));
    if (slug) return `/rolex/${slug}`;
  }
  const shop = path.match(/^\/shop(?:\/([^/]+))?(?:\/([^/]+))?/i);
  if (shop) {
    const [, cat, product] = shop;
    const id = product?.match(/^(\d+)-/)?.[1];
    if (id && byOldId.has(id)) return byOldId.get(id);
    if (cat && shopBrand[cat.toLowerCase()]) return shopBrand[cat.toLowerCase()];
    return "/ure";
  }
  const ure = path.match(/^\/ure\/([^/]+)(?:\/([^/]+))?$/);
  if (ure) return ure[2] ? `/ur/${ure[1]}-${ure[2]}` : `/maerker/${ure[1]}`;
  return null;
}
