/** Knud Pedersens historie. Teksterne er butikkens egne fra "Om os" (den nuværende hjemmeside);
    de engelske er oversættelser af de samme tekster. Fotos er butikkens egne arkivfotos. */
export type Chapter = {
  id?: string;
  year: string;
  da: { title: string; short: string; text: string };
  en: { title: string; short: string; text: string };
  img?: string;
  alt?: { da: string; en: string };
};

export const HISTORY: Chapter[] = [
  {
    year: "1887",
    da: {
      title: "Vestergade",
      short: "Andreas Pedersen startede en urmagerforretning i Vestergade 15-17 og drev den frem til at blive byens førende.",
      text: "Knud Pedersen har rødder tilbage til 1887. På denne tid var Vestergade i Århus byens livligste forretningsgade. Her handlede byens borgere og oplandets gæster efter at have opstaldet deres heste og køretøjer i gårdene. I dette år startede Andreas Pedersen en urmagerforretning Vestergade 15-17 og han drev den frem til at blive byens førende. Allerede dengang med fokus på avanceret teknik og håndværksmæssig tradition formet i gedigen kvalitet.",
    },
    en: {
      title: "Vestergade",
      short: "Andreas Pedersen opened a watchmaker's shop at Vestergade 15-17 and built it into the leading one in town.",
      text: "Knud Pedersen's roots go back to 1887. At that time Vestergade was the busiest shopping street in Aarhus. Townspeople and visitors from the surrounding countryside shopped here after stabling their horses and carriages in the courtyards. That year Andreas Pedersen opened a watchmaker's shop at Vestergade 15-17 and built it into the leading one in town, even then with a focus on advanced technique and a tradition of solid craftsmanship.",
    },
  },
  {
    year: "1949",
    da: {
      title: "Knud Pedersen",
      short: "Knud Pedersen overtog forretningen og ydede fra starten garanti og service fra eget værksted.",
      text: "Denne forretning overtog Knud Pedersen i 1949. Ved fra starten at yde garanti og service fra eget værksted - og udelukkende føre kvalitetsure steg omsætningen og udvidelse blev påkrævet.",
    },
    en: {
      title: "Knud Pedersen",
      short: "Knud Pedersen took over the business and offered warranty and service from his own workshop from day one.",
      text: "Knud Pedersen took over the business in 1949. By offering warranty and service from his own workshop from the very start, and by selling only quality watches, sales grew and the store needed more space.",
    },
    img: "/billeder/historie/1949.jpg",
    alt: { da: "Portræt af Knud Pedersen", en: "Portrait of Knud Pedersen" },
  },
  {
    year: "1958",
    da: {
      title: "Vestergade 3",
      short: "Knud Pedersen købte og restaurerede Vestergade 3, hvor der bag det gamle puds viste sig det skønneste bindingsværk.",
      text: "I 1958 købte Knud Pedersen Vestergade 3, på dette tidspunkt en forfalden ejendom. Bag det gamle puds, som blev slået af ved restaureringen, viste sig det skønneste bindingsværk. Knud Pedersen istandsatte den gamle ejendom og holdt sig ikke blot til facaden. Baggården, baghuset – også i bindingsværk – og svalegangen blev restaureret og istandsat, så der fremstod en smuk idyllisk bygning.",
    },
    en: {
      title: "Vestergade 3",
      short: "Knud Pedersen bought and restored Vestergade 3, where the old plaster hid beautiful half-timbering.",
      text: "In 1958 Knud Pedersen bought Vestergade 3, by then a run-down building. Behind the old plaster, which was knocked off during the restoration, the most beautiful half-timbering appeared. Knud Pedersen restored the old building, and not just the façade. The back yard, the rear building (also half-timbered) and the gallery were restored too, leaving a beautiful, idyllic building.",
    },
    img: "/billeder/historie/1958.jpg",
    alt: { da: "Bindingsværkshuset i Vestergade 3", en: "The half-timbered building at Vestergade 3" },
  },
  {
    year: "1967",
    da: {
      title: "Clemens Torv",
      short: "Knud Pedersen indviede sin forretning på hjørnet af Clemens Torv og Clemens Stræde.",
      text: "I 1967 indviede Knud Pedersen sin højmoderne forretning i Andelsbankens nye bygning på hjørnet af Clemens Torv og Clemens Stræde. Her som i Vestergade var der først og fremmest lagt vægt på et stort udvalg af ure, guld, sølv og juveler af højeste karat, såvel dansk som udenlandsk design, når denne er bedst. En forretning, der fra starten fik publikums gunst.",
    },
    en: {
      title: "Clemens Torv",
      short: "Knud Pedersen opened his store on the corner of Clemens Torv and Clemens Stræde.",
      text: "In 1967 Knud Pedersen opened his state-of-the-art store in Andelsbanken's new building on the corner of Clemens Torv and Clemens Stræde. As in Vestergade, the emphasis was on a wide selection of watches, gold, silver and fine jewellery, in Danish and international design at its best. The store won the public's favour from the start.",
    },
    img: "/billeder/historie/1967.jpg",
    alt: { da: "Butikken på Clemens Torv", en: "The store on Clemens Torv" },
  },
  {
    year: "2017",
    da: {
      title: "Ny ejer",
      short: "Peter S. Christensen tiltrådte som direktør og medejer.",
      text: "I september 2017 tiltrådte Peter S. Christensen som direktør og overtager 50% af selskabet fra afgående direktør Lars Dannemand. De øvrige 50% af selskabet ejes fortsat af Gurli og Knud Pedersens Fond.",
    },
    en: {
      title: "New owner",
      short: "Peter S. Christensen joined as managing director and co-owner.",
      text: "In September 2017 Peter S. Christensen joined as managing director and took over 50% of the company from the outgoing managing director, Lars Dannemand. The other 50% is still owned by Gurli og Knud Pedersens Fond.",
    },
    img: "/billeder/historie/2017.jpg",
    alt: { da: "Peter S. Christensen", en: "Peter S. Christensen" },
  },
  {
    year: "2019",
    da: {
      title: "Clemens Torv",
      short: "Butikken blev bygget om med fokus på eksklusive materialer i den nye Rolex-afdeling.",
      text: "I januar 2019 er butikken bygget om med fokus på eksklusive materialer i den nye Rolex afdeling.",
    },
    en: {
      title: "Clemens Torv",
      short: "The store was rebuilt with a focus on fine materials in the new Rolex department.",
      text: "In January 2019 the store was rebuilt with a focus on fine materials in the new Rolex department.",
    },
    img: "/billeder/historie/2019.jpg",
    alt: { da: "Butikken på Skt. Clemens Torv i dag", en: "The store on Skt. Clemens Torv today" },
  },
];

/** Ægte foto af butikken (facaden på Skt. Clemens Torv, fra butikkens egen hjemmeside) */
export const STORE_PHOTO = { src: "/billeder/historie/2019.jpg", w: 523, h: 300, alt: { da: "Knud Pedersens butik på hjørnet af Skt. Clemens Torv og Clemens Stræde", en: "Knud Pedersen's store on the corner of Skt. Clemens Torv and Clemens Stræde" } };
