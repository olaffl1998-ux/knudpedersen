/**
 * Dansk ↔ engelsk: stier til sprogskifteren og hreflang, og oversættelse af data (specifikationer, filtre,
 * smykketyper og mærketekster). UI-tekster står direkte i komponenterne (en ? "…" : "…").
 */
/** Ure-kategorier (/ure/<slug>) deler adresseniveau med mærkerne på engelsk (/en/watches/<slug>) */
const WATCH_CATS = ["herreure", "dameure", "nyheder", "automatiske-ure", "quartz-ure", "guldure", "titaniumure", "ure-under-25000"];
/** Sider med samme indhold på begge sprog */
const EXACT = [
    ["/", "/en"],
    ["/ure", "/en/watches"],
    ["/smykker", "/en/jewellery"],
    ["/service", "/en/service"],
    ["/om-os", "/en/about"],
    ["/nyheder", "/en/news"],
    ["/kontakt", "/en/visit"],
    ["/oenskeliste", "/en/wishlist"],
    ["/sammenlign", "/en/compare"],
    ["/soeg", "/en/search"],
    ["/book-tid", "/en/book"],
    ["/brugte-ure", "/en/pre-owned"],
];
/** Dynamiske sider: dansk præfiks ↔ engelsk præfiks */
const PREFIX = [
    ["/maerker/montblanc/penne-og-tilbehoer", "/en/watches/montblanc/pens-and-accessories"],
    ["/maerker/", "/en/watches/"],
    ["/ure/", "/en/watches/"],
    ["/ur/", "/en/watch/"],
    ["/smykker/", "/en/jewellery/"],
];
const split = (href) => {
    const i = href.search(/[?#]/);
    return i < 0 ? [href, ""] : [href.slice(0, i), href.slice(i)];
};
const trim = (p) => (p.length > 1 ? p.replace(/\/$/, "") : p);
/** Engelsk adresse til en dansk side, eller null hvis siden kun findes på dansk */
export function enPathOf(da) {
    const [p0, rest] = split(da);
    const p = trim(p0);
    if (p === "/maerker")
        return "/en/watches" + rest;
    const ex = EXACT.find(([d]) => d === p);
    if (ex)
        return ex[1] + rest;
    const pre = PREFIX.find(([d]) => p.startsWith(d));
    if (pre)
        return pre[1] + p.slice(pre[0].length) + rest;
    return null;
}
/** Dansk adresse til en engelsk side */
export function daPathOf(en) {
    const [p0, rest] = split(en);
    const p = trim(p0);
    const ex = EXACT.find(([, e]) => e === p);
    if (ex)
        return ex[0] + rest;
    if (p.startsWith("/en/watches/") && !p.startsWith(PREFIX[0][1])) {
        const tail = p.slice("/en/watches/".length);
        return (WATCH_CATS.includes(tail) ? "/ure/" : "/maerker/") + tail + rest;
    }
    const pre = PREFIX.find(([, e]) => p.startsWith(e));
    if (pre)
        return pre[0] + p.slice(pre[1].length) + rest;
    return "/";
}
/** Link på en engelsk side: peg på den engelske udgave, hvis den findes */
export const L = (href, en) => (en && href.startsWith("/") && !href.startsWith("/en") ? enPathOf(href) ?? href : href);
/** canonical og hreflang for en side, der findes på begge sprog */
export const altFor = (da, en) => {
    const e = enPathOf(da) ?? "/en";
    return { canonical: en ? e : da, languages: { da, en: e, "x-default": da } };
};
/** Oversættelse af data. Ukendte ord vises uændret (fx modelnavne) */
const D = {
    // Specifikationer
    Reference: "Reference", Kollektion: "Collection", Kasse: "Case", "Urværk": "Movement", "Vandtæthed": "Water resistance",
    Skive: "Dial", Urskive: "Dial", "Leveres på": "Supplied on", "Størrelse": "Size", Type: "Type", Metal: "Metal", Varenummer: "Item number", "Mærke": "Brand",
    // Materialer
    Bronze: "Bronze", Carbon: "Carbon", Guld: "Gold", Keramik: "Ceramic", Rosaguld: "Rose gold", "Stål": "Steel", "Stål og guld": "Steel and gold",
    "Sølv": "Silver", Titanium: "Titanium", "Gult guld": "Yellow gold", Hvidguld: "White gold", "18 karat guld": "18 carat gold",
    // Urværk
    Automatik: "Automatic", "Manuelt optræk": "Manual winding", Mekanisk: "Mechanical", Quartz: "Quartz", Solargraph: "Solargraph",
    // Remme og lænker
    "Lænke": "Bracelet", Rem: "Strap", "Lænke i stål": "Steel bracelet", "Læderrem": "Leather strap", Gummirem: "Rubber strap", "Udførelse": "Version",
    // Farver og urskiver
    "Blå": "Blue", Champagne: "Champagne", "Mørk champagne": "Dark champagne", "Grå": "Grey", "Grøn": "Green", Gul: "Yellow", Hvid: "White",
    "Lyserød": "Pink", Orange: "Orange", Perlemor: "Mother-of-pearl", "Hvid perlemor": "White mother-of-pearl", "Rød": "Red", Sort: "Black",
    Turkis: "Turquoise", Opalin: "Opaline", Diamanter: "Diamonds", diamanter: "diamonds", Diamantkrans: "Diamond bezel", diamantkrans: "diamond bezel",
    // Filtre
    Dame: "Women", Herre: "Men", Unisex: "Unisex",
    "Under 34 mm": "Under 34 mm", "34–38 mm": "34–38 mm", "39–41 mm": "39–41 mm", "42 mm og derover": "42 mm and above",
    "Under 15.000 kr.": "Under DKK 15,000", "15.000–30.000 kr.": "DKK 15,000–30,000", "30.000–60.000 kr.": "DKK 30,000–60,000", "Over 60.000 kr.": "Over DKK 60,000",
    // Smykketyper
    Ringe: "Rings", "Øreringe": "Earrings", "Halskæder": "Necklaces", "Armbånd": "Bracelets", Manchetknapper: "Cufflinks", Andet: "Other", Vielsesringe: "Wedding rings",
    // Ure-kategorier
    Herreure: "Men's watches", Dameure: "Women's watches", Nyheder: "New", "Nye ure": "New watches", "Automatiske ure": "Automatic watches",
    "Quartz- og solcelleure": "Quartz and solar watches", "Ure i guld og stål/guld": "Gold and steel/gold watches", "Ure i guld": "Gold watches",
    "Ure i titanium": "Titanium watches", "Ure under 25.000 kr.": "Watches under DKK 25,000",
    "Herreure og unisex-ure fra vores mærker. Kom forbi og prøv dem på.": "Men's and unisex watches from our brands. Drop in and try them on.",
    "Dameure og unisex-ure i mindre størrelser fra vores mærker.": "Women's and unisex watches in smaller sizes from our brands.",
    "De nyeste ure i butikken.": "The newest watches in the store.",
    "Mekaniske ure med automatisk optræk, der trækkes op af håndleddets bevægelser.": "Mechanical watches wound by the movement of your wrist.",
    "Præcise ure med quartz- eller solcelleværk.": "Accurate watches with quartz or solar movements.",
    "Ure i guld og i stål kombineret med guld.": "Watches in gold and in steel combined with gold.",
    "Lette og robuste ure i titanium.": "Light and robust watches in titanium.",
    "Kvalitetsure med en vejledende pris under 25.000 kr.": "Quality watches with a recommended price under DKK 25,000.",
    "Ringe i guld og platin, med og uden diamanter og ædelsten.": "Rings in gold and platinum, with and without diamonds and gemstones.",
    "Ørestikkere, creoler og øreringe i ædle metaller.": "Studs, hoops and earrings in precious metals.",
    "Halskæder og vedhæng i guld og sølv.": "Necklaces and pendants in gold and silver.",
    "Armbånd og armringe i ædle metaller.": "Bracelets and bangles in precious metals.",
    "Manchetknapper til det festlige sæt.": "Cufflinks for the formal suit.",
    // Mærketekster (brands.ts)
    "Tudor kombinerer robuste sportsure med klassisk design og egne manufakturværker. Black Bay og Pelagos er blandt de modeller, vi oftest viser frem i butikken.": "Tudor combines robust sports watches with classic design and in-house manufacture movements. Black Bay and Pelagos are among the models we show most often in the store.",
    "Tysk finurmageri fra Glashütte i Sachsen, hvor næsten alle dele laves i eget hus.": "Fine German watchmaking from Glashütte in Saxony, where almost every part is made in-house.",
    "Fra Chopard fører vi både ure og smykker i verdensklasse, fra Happy Diamonds til Alpine Eagle.": "From Chopard we carry world-class watches and jewellery, from Happy Diamonds to Alpine Eagle.",
    "Breitling er kendt for kronografer til luft, land og hav, med Navitimer som det ikoniske pilotur.": "Breitling is known for chronographs for air, land and sea, with the Navitimer as the iconic pilot's watch.",
    "Omega står bag Speedmaster, det første ur på Månen, og Seamaster-serien af dykkerure.": "Omega is the maker of the Speedmaster, the first watch on the Moon, and the Seamaster diver's watches.",
    "Grand Seiko hylder den japanske spiritualitet, der er dybt inspireret af naturen og årstiderne.": "Grand Seiko celebrates a Japanese spirit deeply inspired by nature and the seasons.",
    "Schweiziske sportsure med rødder i motorsport, fra Carrera til Monaco.": "Swiss sports watches with roots in motor racing, from Carrera to Monaco.",
    "Longines forener tradition og elegance i ure til både hverdag og fest.": "Longines unites tradition and elegance in watches for every day and every occasion.",
    "Klassisk schweizisk urmageri med kollektioner som Riviera og Clifton.": "Classic Swiss watchmaking with collections such as Riviera and Clifton.",
    "Uafhængigt schweizisk mærke med mekaniske ure og fokus på bæredygtighed.": "Independent Swiss maker of mechanical watches with a focus on sustainability.",
    "Doxa har lavet professionelle dykkerure siden 1967, kendt for den orange urskive.": "Doxa has made professional dive watches since 1967, famous for the orange dial.",
    "Montblanc ure, skriveredskaber og læderartikler.": "Montblanc watches, writing instruments and leather goods.",
    "Gucci ure og smykker med italiensk design.": "Gucci watches and jewellery with Italian design.",
    "Dansk urdesign med rene linjer siden 1845.": "Danish watch design with clean lines since 1845.",
    // Smykkemærker (jewellery.ts)
    "Smykker med certificerede diamanter i 18 karat guld: Eternity, Flower, Rainbow Sapphire og tennisarmbånd.": "Jewellery with certified diamonds in 18 carat gold: Eternity, Flower, Rainbow Sapphire and tennis bracelets.",
    "Dansk sølv- og guldsmedekunst siden 1904. Mercy, Offspring, Moonlight Grapes, Reflect, Fusion og Torun.": "Danish silver and goldsmithing since 1904: Mercy, Offspring, Moonlight Grapes, Reflect, Fusion and Torun.",
    "Happy Diamonds, Happy Hearts og Ice Cube: Chopards smykker med de frit bevægelige diamanter og etisk guld.": "Happy Diamonds, Happy Hearts and Ice Cube: Chopard's jewellery with freely moving diamonds and ethical gold.",
    "Smykker i 18 karat guld fra Gucci: Interlocking G, Horsebit, Link to Love og Icon.": "Jewellery in 18 carat gold from Gucci: Interlocking G, Horsebit, Link to Love and Icon.",
    // Mærkesider (brandStyles.ts)
    "Book en tid": "Book an appointment", "Se urene": "See the watches", "Glædelig jul": "Merry Christmas", "Nyhed": "New", "Udforsk": "Explore",
    "Piloturet siden 1952": "The pilot's watch since 1952", "Det alsidige sportsur": "The versatile sports watch", "Dykkerur fra 1957": "Dive watch from 1957",
    "Til surf og dyk": "For surfing and diving", "Robust pilotur": "Robust pilot's watch", "Let kronograf til sport": "Light chronograph for sport",
    "Klassisk elegance": "Classic elegance", "Fra 1960'erne": "From the 1960s",
    "Navitimer med den runde skydelineal blev lavet til piloter.": "The Navitimer, with its circular slide rule, was made for pilots.",
    "Det første ur på Månen": "The first watch on the Moon", "Til hverdag og hav": "For everyday and the sea", "Dykkerur til de store dybder": "Dive watch for great depths",
    "Fra 1957": "From 1957", "Stjernen på urskiven": "The star on the dial", "Se Speedmaster": "See Speedmaster",
    "Japansk urmageri, hvor naturen og årstiderne former hver urskive.": "Japanese watchmaking where nature and the seasons shape every dial.",
    "Grand Seikos nye designsprog: bredere visere, skarpere linjer og bedre læsbarhed.": "Grand Seiko's new design language: broader hands, sharper lines and better legibility.",
    "Linjerne fra 1960'ernes Grand Seiko, med Zaratsu-polerede flader.": "The lines of the 1960s Grand Seiko, with Zaratsu-polished surfaces.",
    "Rolige, klassiske ure med urskiver inspireret af den japanske natur.": "Calm, classic watches with dials inspired by Japanese nature.",
    "Robuste ure til eventyr, med Spring Drive og Hi-Beat-værker.": "Robust watches for adventure, with Spring Drive and Hi-Beat movements.",
    "Et af verdens mest præcise urværker.": "One of the world's most accurate movements.",
    "Glædelig jul fra Longines": "Merry Christmas from Longines", "Klassisk urmageri": "Classic watchmaking", Dykkerure: "Dive watches", "Fra arkiverne": "From the archives", "Pionerånden": "The pioneering spirit",
    "Julens gaver": "Christmas gifts", "De frie diamanter": "The free-moving diamonds", "Fra verdens smukkeste billøb": "From the world's most beautiful car race", "Se Happy Sport": "See Happy Sport",
    "Dykkerure siden 1967": "Dive watches since 1967", "Orange under vandet": "Orange under water", "Den orange urskive er den farve, man ser bedst i dybet.": "The orange dial is the colour you see best in the deep.",
    "Hölstein, Schweiz": "Hölstein, Switzerland", "Uafhængig siden 1904": "Independent since 1904",
    "Oris laver mekaniske ure i Hölstein og har været uafhængig, siden firmaet blev grundlagt.": "Oris makes mechanical watches in Hölstein and has been independent since it was founded.",
    "Julens udvalg": "The Christmas selection", "Født på racerbanen": "Born on the race track", "Det firkantede ikon": "The square icon", "Til havet": "For the sea", "Motorsport på håndleddet": "Motor racing on the wrist",
    "Siden 1830": "Since 1830", "Schweiziske ure fra Vallée de Joux.": "Swiss watches from the Vallée de Joux.",
    "Den 12-kantede sportsklassiker fra 1973, med integreret lænke.": "The 12-sided sports classic from 1973, with an integrated bracelet.",
    "Klassiske ure med rødder i Baume & Merciers arkiver fra 1950'erne.": "Classic watches rooted in Baume & Mercier's archives from the 1950s.",
    "Det rektangulære ur, inspireret af art deco.": "The rectangular watch, inspired by art deco.", "Enkle, tidløse ure til hverdagen.": "Simple, timeless watches for every day.",
    "Ure og smykker": "Watches and jewellery", "Ure fra Villeret og Le Locle": "Watches from Villeret and Le Locle",
    "Montblancs ure laves i Schweiz, hvor urmageriet i Villeret går tilbage til 1858.": "Montblanc's watches are made in Switzerland, where watchmaking in Villeret dates back to 1858.",
    "Inspireret af bjergene": "Inspired by the mountains", "Fra racerløbet": "From the race", "Til hende": "For her",
    "Tysk urmageri siden 1845": "German watchmaking since 1845",
    "Den asymmetriske urskive, hvor timer, minutter og sekunder står hver for sig.": "The asymmetric dial, where hours, minutes and seconds each have their own place.",
    "Robuste ure til hav og eventyr.": "Robust watches for the sea and adventure.", "Design fra 1960'erne og 70'erne.": "Design from the 1960s and 70s.",
    "Ure til hende, med Serenade og Lady Serenade.": "Watches for her, with Serenade and Lady Serenade.",
    "Diamanter i 18 karat guld": "Diamonds in 18 carat gold", "Certificerede diamanter, skabt til at blive båret hver dag": "Certified diamonds, made to be worn every day",
    "Dansk design siden 1904": "Danish design since 1904", "Bløde, organiske former i sølv og guld.": "Soft, organic shapes in silver and gold.",
    "Vævede linjer inspireret af tekstilkunst.": "Woven lines inspired by textile art.", "De frit bevægelige diamanter, siden 1976.": "The freely moving diamonds, since 1976.",
    "Smykker i 18 karat guld": "Jewellery in 18 carat gold",
    // Tudor (tudor.ts)
    "Julens udvalg 2026": "The Christmas selection 2026", "Se julens udvalg": "See the Christmas selection", "Nyhed 2026": "New for 2026", "Se Tudor Northflag": "See Tudor Northflag",
    Partnerskab: "Partnership", "Tudor og UTMB": "Tudor and UTMB", "Se sportsurene": "See the sports watches",
    "Arven fra Tudors dykkerure": "The heritage of Tudor's dive watches", "Proportioner fra 1958": "Proportions from 1958", "Bygget til dybet": "Built for the deep",
    "Klassisk og tidløs": "Classic and timeless", "Til eventyret": "For adventure", "Nyhed 2026 med GMT": "New for 2026, with GMT",
    "Din urstil": "Your watch style", Sportsure: "Sports watches", "Klassiske ure": "Classic watches",
    "Et århundrede med Tudor": "A century of Tudor", "Oplev Tudor gennem årtierne": "Discover Tudor through the decades", "Læs mere hos Tudor": "Read more at Tudor",
};
/** Oversæt en dataværdi til engelsk (sammensatte værdier som "Perlemor med 11 diamanter" oversættes led for led) */
export function tr(s, en) {
    if (!s)
        return "";
    if (!en)
        return s;
    if (D[s])
        return D[s];
    if (s.includes(", "))
        return s.split(", ").map((x) => tr(x, true)).join(", ");
    const m = s.match(/^(.+?) med (.+)$/);
    if (m)
        return `${tr(m[1], true)} with ${tr(m[2], true)}`;
    const n = s.match(/^(\d+) diamanter$/);
    if (n)
        return `${n[1]} diamonds`;
    return s;
}
/** Smykkenavne fra webshoppen er på dansk; på engelsk oversættes de beskrivende ord (mærke- og kollektionsnavne bliver stående) */
const NAME_WORDS = {
    "sølv": "silver", "halskæde": "necklace", "lariat-halskæde": "lariat necklace", "tennishalskæde": "tennis necklace", "øreringe": "earrings", "ørering": "earring",
    "ørestikker": "ear studs", "ørestik": "ear stud", "creoler": "hoops", "vedhæng": "pendant", "armring": "bangle", "armbånd": "bracelet", "tennisarmbånd": "tennis bracelet",
    "kædearmbånd": "chain bracelet", "manchetknapper": "cufflinks", "signetring": "signet ring", "hårspænde": "hair clip", "med": "with", "og": "and", "i": "in",
    "lille": "small", "små": "small", "stor": "large", "store": "large", "mellem": "medium", "tynd": "thin", "tyndt": "thin", "smal": "narrow", "smalt": "narrow",
    "bred": "wide", "lange": "long", "enkel": "single", "åben": "open", "klassik": "classic", "ovale": "oval", "firkantet": "square",
    "hvide": "white", "sort": "black", "sorte": "black", "hvidguld": "white gold", "hvidguld-": "white gold", "gulguld": "yellow gold", "gulguld-": "yellow gold",
    "rosaguld": "rose gold", "diamanter": "diamonds", "brillianter": "brilliants", "rhodineret": "rhodium-plated",
};
export function trName(name, en) {
    if (!en)
        return name;
    return name.replace(/[\p{L}-]+/gu, (w) => {
        const t = NAME_WORDS[w.toLowerCase()];
        if (!t)
            return w;
        return w[0] === w[0].toUpperCase() && w[0] !== w[0].toLowerCase() ? t[0].toUpperCase() + t.slice(1) : t;
    });
}
