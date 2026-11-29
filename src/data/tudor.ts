/**
 * Tudor-siden (/maerker/tudor). Alt billed- og videomateriale er officielt Tudor-materiale.
 * Videoerne ligger i public/video/tudor: originalen fra Tudor (AV1) og en H.264-udgave til browsere uden AV1 (fx ældre iPhones).
 */
const V = (k: string) => ({ av1: `/video/tudor/${k}.mp4`, h264: `/video/tudor/${k}-h264.mp4`, mobile: `/video/tudor/${k}-m.mp4`, poster: `/video/tudor/${k}.jpg` });
export type TudorVideo = ReturnType<typeof V>;

export type TudorSlide = {
  key: string; eyebrow: string; title: string; cta: { label: string; href: string };
  video: TudorVideo;
};

export const tudorSlides: TudorSlide[] = [
  {
    key: "festive", eyebrow: "Julens udvalg 2026", title: "Glædelig jul",
    cta: { label: "Se julens udvalg", href: "#udvalgte" },
    video: V("festive"),
  },
  {
    key: "northflag", eyebrow: "Nyhed 2026", title: "Tudor Northflag",
    cta: { label: "Se Tudor Northflag", href: "/maerker/tudor/northflag" },
    video: V("northflag"),
  },
  {
    key: "utmb", eyebrow: "Partnerskab", title: "Tudor og UTMB",
    cta: { label: "Se sportsurene", href: "/maerker/tudor/pelagos" },
    video: V("utmb"),
  },
];

/** Farven bag hver kollektions kort (bag de officielle produktbilleder) */
export const tudorFamilyTone: Record<string, string> = {
  "Black Bay": "linear-gradient(160deg, #1d2430 0%, #0b0e14 100%)",
  "Black Bay Fifty-Eight": "linear-gradient(160deg, #2b2620 0%, #100d0a 100%)",
  Pelagos: "linear-gradient(160deg, #10304a 0%, #06121d 100%)",
  "1926": "linear-gradient(160deg, #e9e2d6 0%, #cfc4b2 100%)",
  Ranger: "linear-gradient(160deg, #3a3a2a 0%, #15150e 100%)",
  Northflag: "linear-gradient(160deg, #2a2d33 0%, #0d0f12 100%)",
  Monarch: "linear-gradient(160deg, #5a4a33 0%, #241c12 100%)",
};
/** Kollektioner uden egen farve får en neutral mørk tone (ikke Black Bays) */
export const tudorDefaultTone = "linear-gradient(160deg, #2c2a27 0%, #121110 100%)";

export const tudorFamilyText: Record<string, string> = {
  "Black Bay": "Arven fra Tudors dykkerure",
  "Black Bay Fifty-Eight": "Proportioner fra 1958",
  Pelagos: "Bygget til dybet",
  "1926": "Klassisk og tidløs",
  Ranger: "Til eventyret",
  Northflag: "Nyhed 2026 med GMT",
  Monarch: "Nyhed 2026",
};

/** Sportsure og klassiske ure. Sportsure vises med UTMB-videoen, klassiske med Tudors Monarch-kampagne (fører til Monarch) */
export const tudorStyles = [
  { key: "sport", eyebrow: "Din urstil", title: "Sportsure", href: "/maerker/tudor/pelagos", video: tudorSlides[2].video },
  { key: "classic", eyebrow: "Klassiske ure", title: "Tudor Monarch", href: "/maerker/tudor/monarch", image: "/billeder/pics/_thumbs/tudor-monarch-computer.w2400.h880.jpg" },
] as const;

/** Banneret "Tudor gennem årtierne" */
export const tudorCentury = { eyebrow: "Et århundrede med Tudor", title: "Oplev Tudor gennem årtierne", cta: { label: "Læs mere hos Tudor", href: "https://www.tudorwatch.com/da" }, video: V("century") };

/** "Udvalgte Tudor-ure": valgt i hånden blandt nyhederne og de mest efterspurgte stålmodeller (ikke de dyreste) */
export const tudorFeaturedRefs = [
  "M9140G1A0U-0001", // Northflag (nyhed 2026)
  "M2639W1A0U-0001", // Monarch (nyhed 2026)
  "M7941A1A0RU-0001", // Black Bay 41
  "M79830RB-0001", // Black Bay GMT
  "M79000N-0001", // Black Bay 54
  "M25407N-0001", // Pelagos 39
  "M79470-0001", // Black Bay Pro
  "M79950-0001", // Ranger
  "M91550-0002", // 1926 39 mm
];
/** Billedet på hver kollektions kort: den klassiske model i stedet for den dyreste */
export const tudorFamilyCover: Record<string, string> = {
  "Black Bay": "M7941A1A0RU-0001",
  Pelagos: "M25407N-0001",
  "1926": "M91550-0002",
  Ranger: "M79950-0001",
  Northflag: "M9140G1A0U-0001",
  Monarch: "M2639W1A0U-0001",
};
