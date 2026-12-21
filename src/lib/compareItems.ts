import type { CmpItem } from "@/components/CompareClient";
import { getBrand, modelHref, modelKey, models } from "@/data/catalog";
import { dialColors } from "@/data/dialColors";

/** Ure til sammenligningen (Rolex er ikke med, Rolex' egne regler). Rækkenavne oversættes i CompareClient */
export const compareItems = (): CmpItem[] =>
  models
    .filter((m) => !getBrand(m.brand)?.rolex)
    .map((m) => ({
      key: modelKey(m), brand: getBrand(m.brand)!.name, name: m.name, ref: m.ref, price: m.price, image: m.image ?? null, href: modelHref(m),
      rows: {
        "Størrelse": m.size || "",
        "Kasse": m.specs.Kasse || "",
        "Urværk": m.specs["Urværk"] || "",
        "Vandtæthed": m.specs["Vandtæthed"] || "",
        "Urskive": m.specs.Skive || dialColors[modelKey(m)] || "",
        "Leveres på": m.specs["Leveres på"] || "",
        "Kollektion": m.specs.Kollektion || m.collection || "",
      },
    }));
