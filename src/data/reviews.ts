/** Ægte kundeanmeldelser fra Google. Tom, indtil butikken leverer dem (navn, dato, tekst og link til anmeldelsen).
    Sektionen på forsiden vises først, når listen har indhold. Opdigt aldrig anmeldelser. */
export type Review = { text: string; name: string; date: string; rating?: number; url: string };

export const REVIEW_SOURCE = { name: "Google", url: "" };
export const REVIEWS: Review[] = [];
