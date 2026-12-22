let nu = null;
const brugere = new Set();
/** Kaldes af rammen om siden, før noget vises */
export function saetKatalog(f) {
    if (!f || f.v === nu?.v)
        return;
    nu = f;
    brugere.forEach((b) => b(f));
}
export const katalogUdgave = () => nu?.v ?? "";
/** Varen, der er valgt til "I fokus" på forsiden */
export const iFokus = () => nu?.f ?? null;
/** Billeder fra admin ligger i billedlageret. Billeder fra den gamle webshop ligger i public/billeder */
const adresse = (src, base) => (src.startsWith("lager/") ? `${base}/storage/v1/object/public/produkter/${src}` : src);
export function ekstra(r, base) {
    const b = (r.billeder ?? []).map((x) => ({ ...x, src: adresse(x.src, base) }));
    const x = { image: b[0]?.src };
    if (b.length > 1 || b[0]?.da || b[0]?.en)
        x.billeder = b;
    if (r.status && r.status !== "Spørg butikken")
        x.status = r.status;
    if (r.tekst_da || r.tekst_en)
        x.tekst = { ...(r.tekst_da ? { da: r.tekst_da } : {}), ...(r.tekst_en ? { en: r.tekst_en } : {}) };
    return x;
}
/** Holder en liste af varer opdateret. Listen ændres på stedet, så alle sider ser det samme */
export function foelgKatalog(liste, hoererTil, til, fra) {
    const fast = [...liste];
    const raekker = () => fast.map(til);
    const brug = (f) => {
        const skjult = new Set(f.s), ud = [];
        fast.forEach((v, i) => { const r = til(v, i); if (skjult.has(r.noegle))
            return; const d = f.r[r.noegle]; ud.push(d ? fra({ ...r, ...d }, f.b) : v); });
        for (const r of f.n)
            if (hoererTil(r.kategori))
                ud.push(fra(r, f.b));
        liste.splice(0, liste.length, ...ud);
    };
    brugere.add(brug);
    if (nu)
        brug(nu);
    return raekker;
}
