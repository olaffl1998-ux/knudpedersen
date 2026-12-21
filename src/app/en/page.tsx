import type { Metadata } from "next";
import Link from "next/link";
import CampaignHero, { type Campaign } from "@/components/CampaignHero";
import { rolexAssets } from "@/data/rolexAssets";
import { enAlternates, enJewellery, enWatchBrands } from "@/data/en";
import VisitBlock from "@/components/en/VisitBlock";
import { showroomBrands } from "@/data/brands";
import HomeIntro from "@/components/HomeIntro";
import HistoryTimeline from "@/components/HistoryTimeline";
import Reviews from "@/components/Reviews";
import Social from "@/components/Social";

export const metadata: Metadata = {
  title: { absolute: "Knud Pedersen – Watches and jewellery in Aarhus | Official Rolex Retailer" },
  description: "Watches and jewellery in Aarhus, Denmark, since 1887 – on Skt. Clemens Torv since 1967. Official Rolex Retailer and authorised dealer of Tudor, Omega, Breitling, Chopard, Georg Jensen and more.",
  alternates: enAlternates("/en"),
  openGraph: { locale: "en_GB" },
};

const T = "/billeder/pics/_thumbs/";
const campaigns: Campaign[] = [
  { brand: "Grand Seiko", title: "Snowflake, inspired by nature", href: "/en/watches/grand-seiko", desktop: `${T}GS_Snowflake_logo_Desktop_2400x1100.w2400.h880.jpg`, mobile: `${T}GS_Snowflake_logo_Mobile_640x640-1.w640.h640.jpg` },
  { brand: "Marselis Jewellery", title: "Diamonds in 18 carat gold", href: "/en/jewellery/marselis", desktop: `${T}0641-0554-4-Marselis--banner_desktop.w2400.h880.jpg`, mobile: `${T}0641-0554-4-Marselis--banner_mobile.w640.h640.jpg` },
  { brand: "TAG Heuer", title: "Designed to win", href: "/en/watches/tag-heuer", desktop: `${T}2400x1100px_TAGH-DTW26-HolidaySeason_NESE_KnudPedersen.w2400.h880.jpg`, mobile: `${T}640x640px_TAGH-DTW26-HolidaySeason_NESE_KnudPedersen.w640.h640.jpg` },
  { brand: "Georg Jensen", title: "Jewellery of the season", href: "/en/jewellery/georg-jensen", desktop: `${T}GJ_AW26_JW_Seasonal-_WS-eCom-banner_2400x1100px-1.w2400.h880.jpg`, mobile: `${T}GJ_AW26_JW_Seasonal-_WS-eCom-banner_640x640px.w640.h640.jpg` },
  { brand: "Gucci", title: "Interlocking G", href: "/en/watches/gucci", desktop: `${T}Gucci_GUCCI_INTERLOCKING_BANGLE_2400x1100.w2400.h880.jpg`, mobile: `${T}Gucci_GUCCI_INTERLOCKING_BANGLE_640x640.w640.h640.jpg` },
];

const stories = [
  { href: "/en/service", img: "/billeder/pics/Service_billede_forside.webp", alt: "Watchmaker at the bench in Knud Pedersen's workshop", title: "Professional service", text: "Our qualified watchmakers follow the manufacturers' training and are approved to service your watch.", cta: "About service" },
  { href: "/rolex/servicing", img: "/billeder/pics/Rolex/v7images/discover-rolex-page-assets/discover-rolex-page-assets-landscape/keep-exploring-landscape/rolex-keep-exploring-servicing-2234_rolex-sav_retailers_176_controle-final_mise_heure_v2-landscape.jpg", alt: "Rolex servicing", title: "Authorised Rolex service centre", text: "Our Rolex-trained watchmakers service your Rolex to Rolex's own standards.", cta: "Rolex servicing" },
  { href: "/en/book", img: "/billeder/pics/Bundslider_Knud-Pedersen_11.jpg", alt: "The staff at Knud Pedersen on Skt. Clemens Torv", title: "Personal advice in the store", text: "Book an appointment and we will have the watches or jewellery ready when you arrive. Appointments last one hour.", cta: "Book an appointment" },
];

export default function HomeEn() {
  const s = rolexAssets.slides[0];
  const brandCount = showroomBrands.length;
  return (
    <>
      {/* Rolex først, som på den danske forside. Rolex' billede vises uændret */}
      <section className="ed-bleed ed-bleed--first" aria-label="Rolex">
        <Link href={s.href} className="rolex-banner">
          <picture>
            <source media="(max-width: 767px)" srcSet={s.mobile} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.desktop} alt={s.alt} loading="eager" fetchPriority="high" />
          </picture>
          <span className="rolex-banner__cap"><small>Rolex</small><strong>Official Rolex Retailer</strong><em>Discover</em></span>
        </Link>
      </section>

      <HomeIntro en />

      <section className="ed-intro ed-welcome">
        <div className="container">
          <p className="ed-statement ed-statement--quote">Since 1887 we have helped people in Aarhus find watches and jewellery that last for generations. Come by, or book an appointment with an adviser.</p>
          <ul className="ed-facts ed-facts--gold">
            <li><small>Since</small><strong>1887</strong><span>Founded in Vestergade · on Clemens Torv since 1967</span></li>
            <li><small>Selected</small><strong>{brandCount}</strong><span>Brands with manufacturer&apos;s warranty</span></li>
            <li><small>Official</small><strong>Rolex</strong><span>Retailer and authorised service centre</span></li>
          </ul>
        </div>
      </section>

      <section className="hp-section" aria-labelledby="en-watches">
        <div className="container">
          <div className="hp-jw__head"><span className="label">Watches</span><h2 id="en-watches">Our watch brands</h2><p>Authorised dealer of the finest Swiss, German and Japanese watchmakers.</p></div>
          <ul className="en-brands">
            <li><Link href="/rolex/discover"><strong>Rolex</strong><span>Official Rolex Retailer</span></Link></li>
            {enWatchBrands.map((b) => <li key={b.slug}><Link href={`/en/watches/${b.slug}`}><strong>{b.name}</strong><span>{b.text}</span></Link></li>)}
          </ul>
          <div className="hp-jw__cta"><Link className="btn" href="/en/watches">All watch brands</Link></div>
        </div>
      </section>

      <CampaignHero slides={campaigns} />

      <HistoryTimeline en />

      <section className="hp-section hp-jw" aria-labelledby="en-jewel">
        <div className="container">
          <div className="hp-jw__head"><span className="label">Jewellery</span><h2 id="en-jewel">Jewellery in precious metals</h2><p>Rings, earrings, necklaces and bracelets with certified diamonds from four of the finest jewellery houses.</p></div>
          <ul className="hp-jw__tiles">
            {enJewellery.map((t) => (
              <li key={t.href}><Link href={t.href} className="hp-jw__tile">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <span className="hp-jw__img"><img src={t.img} alt={`${t.name}: ${t.line}`} loading="eager" /></span>
                <span className="hp-jw__name">{t.name}</span><span className="hp-jw__line">{t.line}</span>
              </Link></li>
            ))}
          </ul>
          <div className="hp-jw__cta"><Link className="btn" href="/en/jewellery">Explore jewellery</Link></div>
        </div>
      </section>

      <section className="hp-section hp-stories" aria-labelledby="en-svc">
        <div className="container">
          <div className="section-head"><div><span className="label">The workshop and the store</span><h2 id="en-svc">Service that lasts for generations</h2></div><Link className="btn btn--outline" href="/en/service">Service and repair</Link></div>
          <ul className="story-cards">
            {stories.map((st) => (
              <li key={st.title}>
                <Link href={st.href} className="story-card">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <span className="story-card__media"><img src={st.img} alt={st.alt} loading="lazy" decoding="async" /></span>
                  <h3>{st.title}</h3>
                  <p>{st.text}</p>
                  <span className="link-arrow">{st.cta}</span>
                </Link>
              </li>
            ))}
          </ul>
          <ul className="svc-mini">
            <li><strong>Full service</strong> of movement, case and bracelet to the manufacturer&apos;s standards</li>
            <li><strong>Battery and strap</strong>, often while you wait</li>
            <li><strong>Jewellery service</strong>: pearl restringing, cleaning and ring resizing</li>
          </ul>
        </div>
      </section>

      <Reviews en />

      <Social />

      <VisitBlock />
    </>
  );
}
