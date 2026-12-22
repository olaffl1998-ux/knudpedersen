import { harNyheder } from "@/data/indhold";
import { MARC_HARIT_LIVE, SITE_URL } from "@/lib/site";
import { collectionSlug, getModelsForBrand, modelHref, models, nonRolexBrands } from "@/data/catalog";
import { jewelleryCategories, watchCategories } from "@/data/categories";
import { jewelleryBrandList, pieces } from "@/data/jewellery";
import { rolexAccessories, rolexCollections, rolexModels } from "@/data/rolex";
import { PENS_DA, pensLive, penHref, pens } from "@/data/pens";
import { enPathOf } from "@/lib/i18n";
/** Alle sider til sitemap.xml. Sider, der findes på begge sprog, får hreflang til hinanden */
export function sitemapEntries() {
    const da = [
        "/", "/ure", "/maerker", "/smykker", "/vielsesringe", "/brugte-ure", "/service", "/om-os", "/kontakt", "/book-tid",
        "/handelsbetingelser", "/privatlivspolitik", "/cookiepolitik", "/tilgaengelighed", "/ringstoerrelse", ...(harNyheder() ? ["/nyheder"] : []),
        ...nonRolexBrands.map((b) => `/maerker/${b.slug}`),
        ...nonRolexBrands.flatMap((b) => Array.from(new Set(getModelsForBrand(b.slug).map((m) => m.collection).filter(Boolean))).map((c) => `/maerker/${b.slug}/${collectionSlug(c)}`)),
        ...watchCategories.map((c) => `/ure/${c.slug}`),
        ...jewelleryCategories.map((c) => `/smykker/${c.slug}`),
        ...models.map(modelHref),
        ...jewelleryBrandList.map((b) => `/smykker/${b.slug}`),
        ...(MARC_HARIT_LIVE ? ["/smykker/marc-harit"] : []),
        ...pieces.map((p) => `/smykker/${p.brand}/${p.slug}`),
        ...(pensLive() ? [PENS_DA, ...pens.map(penHref)] : []),
    ];
    const rolex = [
        ...["discover", "watches", "new-watches", "watchmaking", "servicing", "servicing-procedure", "servicing-prices", "world-of-rolex", "knud-pedersen", "contact-aarhus", "accessories"].map((p) => `/rolex/${p}`),
        ...rolexCollections.map((c) => `/rolex/${c.slug}`),
        ...rolexModels.map((m) => `/rolex/${m.slug}`),
        ...rolexAccessories.map((a) => `/rolex/accessories/${a.slug}`),
    ];
    const abs = (p) => `${SITE_URL}${p === "/" ? "" : p}`;
    const out = [];
    const seen = new Set();
    for (const p of da) {
        if (seen.has(p))
            continue;
        seen.add(p);
        // /maerker og /ure har samme engelske side; kun /ure får hreflang
        const en = p === "/maerker" ? null : enPathOf(p);
        if (en && !seen.has(en)) {
            seen.add(en);
            const alternates = { da: abs(p), en: abs(en) };
            out.push({ url: abs(p), alternates }, { url: abs(en), alternates });
        }
        else
            out.push({ url: abs(p) });
    }
    for (const p of rolex)
        out.push({ url: abs(p) });
    return out;
}
