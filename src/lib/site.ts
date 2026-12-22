import { WEEKLY, WEEKLY_GROUPS } from "@/data/hours";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://knudpedersen.dk").replace(/\/$/, "");

/**
 * LANCERING – én fælles indstilling.
 * false: forhåndsvisningsbjælken vises, og hele siden er "noindex" (robots.txt spærrer også).
 * true: bjælken forsvinder, og søgemaskiner må indeksere siden. Sættes først, når Knud Pedersen skriver, at siden skal lanceres.
 */
export const LAUNCHED = false;
export const SHOW_PREVIEW_BANNER = !LAUNCHED;

/** Nyheder og arrangementer: links vises først, når der er rigtigt indhold på /nyheder */
export const NEWS_LIVE = false;
/** Marc'Harit-perler: siden /smykker/marc-harit er bygget, men skjult (404, ikke i menu eller sitemap), indtil butikken bekræfter, at mærket stadig føres */
export const MARC_HARIT_LIVE = false;

export const business = {
  name: "Knud Pedersen",
  legalName: "Knud Pedersen A/S",
  cvr: "78299428",
  street: "Skt. Clemens Torv 6",
  postalCode: "8000",
  city: "Aarhus C",
  country: "DK",
  phone: "86 12 17 99",
  phoneE164: "+4586121799",
  email: "sktclemenstorv@knudpedersen.dk",
  geo: { lat: 56.1563067, lng: 10.2087654 },
  instagram: "https://www.instagram.com/knud_pedersen_ure_og_smykker/",
  facebook: "https://www.facebook.com/urmagerknudpedersen/",
  // Åbningstider styres af src/data/hours.ts
  openingHours: WEEKLY_GROUPS.map((g) => ({ label: g.da, labelEn: g.en, days: g.schema, opens: WEEKLY[g.days[0]]!.opens, closes: WEEKLY[g.days[0]]!.closes })),
} as const;

export type NavItem = { href: string; label: string; key: string; mega?: string };

export const mainNav: readonly NavItem[] = [
  { href: "/rolex/discover", label: "Rolex", key: "rolex" },
  { href: "/ure", label: "Ure", key: "ure", mega: "ure" },
  { href: "/smykker", label: "Smykker", key: "smykker", mega: "smykker" },
  { href: "/maerker", label: "Mærker", key: "maerker", mega: "maerker" },
  { href: "/service", label: "Service", key: "service", mega: "service" },
  { href: "/om-os", label: "Om os", key: "om-os", mega: "om-os" },
];

export const formatPrice = (n: number) => `${n.toLocaleString("da-DK")} kr.`;
/** 0 = pris på forespørgsel */
export const priceText = (n: number, en?: boolean) => (n ? formatPrice(n) : en ? "Price on request" : "Pris på forespørgsel");
/** Sorterer efter pris. Varer uden pris står altid til sidst */
export const byPrice = (retning: 1 | -1) => (a: { price: number }, b: { price: number }) => (a.price && b.price ? (a.price - b.price) * retning : (a.price ? 0 : 1) - (b.price ? 0 : 1));

/** Rolex-uret (Rolex' iframe). Nøglen er den, den nuværende knudpedersen.dk bruger. */
export const ROLEX_CLOCK_KEY = process.env.NEXT_PUBLIC_ROLEX_CLOCK_API_KEY || "a3fd140c73bc8f81cc1b8d85379ba066";
export const rolexClockSrc = (colour: "gold" | "green" = "gold") => `https://static.rolex.com/retailers/clock/?colour=${colour}&apiKey=${ROLEX_CLOCK_KEY}&lang=da`;

/** Fuld adresse til søgemaskiner. Billeder fra admin har allerede en */
export const absUrl = (src: string) => (/^https?:/.test(src) ? src : `${SITE_URL}${src}`);
/** Lille udgave (480 px) af et produktbillede til lister og kort. Store billeder bruges kun på produktsiden */
export const thumb = (src: string) => src.includes("/lager/") ? src.replace("_m_", "_s_") : (src.startsWith("/billeder/shop/") && !src.includes("/shop/s/") ? src.replace("/billeder/shop/", "/billeder/shop/s/") : src);

/**
 * LOGO – skjoldet fra butikkens egen logofil (billede på 138 × 183 px, som Lars sendte 21.12.2026). Tallene er filens forhold.
 * Når den originale SVG-fil kommer: læg den i public/logo/ og ret stierne her. Så skifter logoet i top, menu og bund.
 *   dark: mørkt skjold til lys baggrund · light: lyst skjold til mørk baggrund
 */
export const LOGO: { dark: string; light: string; width: number; height: number } = {
  dark: "/logo/kp-skjold-moerk.png",
  light: "/logo/kp-skjold-lys.png",
  width: 138,
  height: 183,
};
