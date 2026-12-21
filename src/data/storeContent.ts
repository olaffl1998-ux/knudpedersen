/** Indhold, som butikken skal levere. Komponenterne er bygget, men vises først, når listerne har indhold.
    Opdigt aldrig priser, navne, roller eller fotos. */

/** "Fra"-priser på værkstedets ydelser (DKK inkl. moms). Eksempel på format:
    { da: "Batteriskift", en: "Battery change", from: 0, note?: { da: "", en: "" } } */
export type ServicePrice = { da: string; en: string; from: number; note?: { da: string; en: string } };
export const SERVICE_PRICES: ServicePrice[] = [];

/** Medarbejdere til "Om os": navn, foto (sti i /public) og rolle på dansk og engelsk */
export type StaffMember = { name: string; photo: string; role: { da: string; en: string } };
export const STAFF: StaffMember[] = [];
