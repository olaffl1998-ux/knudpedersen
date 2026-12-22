/** Formål i den almindelige booking. Gemmes altid med det danske navn, så personalet kan filtrere på det, og vises på kundens sprog */
export const FORMAAL = [
    { key: "ur", da: "Se eller prøve et ur", en: "See or try on a watch" },
    { key: "smykker", da: "Smykker", en: "Jewellery" },
    { key: "vielsesringe", da: "Vielsesringe", en: "Wedding rings" },
    { key: "service", da: "Service eller reparation", en: "Service or repair" },
    { key: "andet", da: "Andet", en: "Something else" },
];
export const formaalEn = (da) => FORMAAL.find((x) => x.da === da)?.en ?? da;
