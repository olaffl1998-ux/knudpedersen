import { weekGroups } from "@/data/hours";
import { altFor, daPathOf, enPathOf } from "@/lib/i18n";
/** Engelsk version af siden (til turister og udenlandske kunder). Tekster, der går igen på de engelske sider */
const T = "/billeder/pics/_thumbs/";

export const enNav = [
  { href: "/rolex/discover", label: "Rolex" },
  { href: "/en/watches", label: "Watches" },
  { href: "/en/jewellery", label: "Jewellery" },
  { href: "/en/service", label: "Service" },
  { href: "/en/about", label: "About" },
  { href: "/en/visit", label: "Visit us" },
] as const;

/** Engelske åbningstider – afledt af src/data/hours.ts */
export const enHours = () => weekGroups().map((g) => ({ label: g.en, time: g.hours ? `${g.hours.opens}–${g.hours.closes}` : "Closed" }));

/** Kort engelsk introduktion til hvert urmærke */
export const enWatchBrands: { slug: string; name: string; text: string }[] = [
  { slug: "tudor", name: "Tudor", text: "Robust sports watches with classic design and in-house manufacture movements, from Black Bay to Pelagos." },
  { slug: "glashutte-original", name: "Glashütte Original", text: "Fine German watchmaking from Glashütte in Saxony, where almost every part is made in-house." },
  { slug: "chopard", name: "Chopard", text: "Watches and jewellery of the highest order, from Happy Diamonds to Alpine Eagle." },
  { slug: "breitling", name: "Breitling", text: "Chronographs for air, land and sea, with the Navitimer as the iconic pilot's watch." },
  { slug: "omega", name: "Omega", text: "The maker of the Speedmaster, the first watch on the Moon, and the Seamaster diver's watches." },
  { slug: "grand-seiko", name: "Grand Seiko", text: "Japanese watchmaking inspired by nature and the seasons, finished by hand." },
  { slug: "tag-heuer", name: "TAG Heuer", text: "Swiss sports watches with roots in motor racing, from Carrera to Monaco." },
  { slug: "longines", name: "Longines", text: "Tradition and elegance in watches for every day and every occasion." },
  { slug: "baume-mercier", name: "Baume & Mercier", text: "Classic Swiss watchmaking with collections such as Riviera and Clifton." },
  { slug: "oris", name: "Oris", text: "Independent Swiss watchmaker of mechanical watches with a focus on sustainability." },
  { slug: "doxa", name: "Doxa", text: "Professional dive watches since 1967, famous for the orange dial." },
  { slug: "montblanc", name: "Montblanc", text: "Watches, writing instruments and leather goods." },
  { slug: "gucci", name: "Gucci", text: "Watches and jewellery in the unmistakable Gucci style." },
  { slug: "ole-mathiesen", name: "Ole Mathiesen", text: "Danish design with clean lines." },
];

export const enJewellery = [
  { href: "/en/jewellery/marselis", name: "Marselis Jewellery", line: "Diamonds in 18 carat gold", text: "Certified diamonds in 18 carat gold: Eternity, Flower, Rainbow Sapphire and tennis bracelets.", img: "/billeder/shop/R-ASO4-S-GG-Aisling-Ring-Oval-Center-Round-Sides-GG-standing-1200.webp", zoom: 1, alt: "Marselis Elegance ring in gold with diamonds" },
  { href: "/en/jewellery/georg-jensen", name: "Georg Jensen", line: "Fusion", text: "Danish silver and goldsmithing since 1904: Mercy, Offspring, Moonlight Grapes, Reflect, Fusion and Torun.", img: "/billeder/shop/20000332.webp", zoom: 1.12, alt: "Georg Jensen Fusion ring in white gold" },
  { href: "/en/jewellery/chopard", name: "Chopard", line: "Happy Diamonds", text: "Happy Diamonds, Happy Hearts and Ice Cube: jewellery with freely moving diamonds and ethical gold.", img: "/billeder/shop/798232-9001.webp", zoom: 1, alt: "Chopard Happy Spirit pendant with moving diamonds" },
  { href: "/en/jewellery/gucci", name: "Gucci", line: "Interlocking G", text: "Jewellery in 18 carat gold: Interlocking G, Horsebit, Link to Love and Icon.", img: "/billeder/shop/YBD786563002_001.webp", zoom: 1.3, alt: "Gucci Interlocking earrings with green enamel" },
];

export const enJewelleryTypes = [
  { href: "/en/jewellery/ringe", label: "Rings" },
  { href: "/en/jewellery/oereringe", label: "Earrings" },
  { href: "/en/jewellery/halskaeder", label: "Necklaces" },
  { href: "/en/jewellery/armbaand", label: "Bracelets" },
  { href: "/en/jewellery/manchetknapper", label: "Cufflinks" },
  { href: "/vielsesringe", label: "Wedding rings" },
];

/** canonical og hreflang (stierne styres af src/lib/i18n.ts) */
export const enAlternates = (en: string) => altFor(daPathOf(en), true);
export const daAlternates = (da: string) => (enPathOf(da) ? altFor(da, false) : { canonical: da });
