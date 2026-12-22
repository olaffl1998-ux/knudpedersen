import Link from "next/link";
import { SITE_URL, business } from "@/lib/site";
import { upcomingSpecial } from "@/data/hours";
import { STORE_PHOTO } from "@/data/history";

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export type Crumb = { name: string; href: string };

export function Breadcrumbs({ items, en }: { items: Crumb[]; en?: boolean }) {
  const all = [{ name: en ? "Home" : "Forside", href: en ? "/en" : "/" }, ...items];
  return (
    <nav className="crumbs" aria-label={en ? "Breadcrumbs" : "Brødkrummer"}>
      <ol>
        {all.map((c, i) => (
          <li key={c.href}>
            {i === all.length - 1 ? <span aria-current="page">{c.name}</span> : <Link href={c.href}>{c.name}</Link>}
          </li>
        ))}
      </ol>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: all.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${SITE_URL}${c.href}` })),
        }}
      />
    </nav>
  );
}

/** Regnes ud ved hver visning, fordi åbningstiderne kan rettes i admin */
export const storeJsonLd = () => ({
  "@context": "https://schema.org",
  "@type": "JewelryStore",
  "@id": `${SITE_URL}/#butik`,
  name: business.name,
  legalName: business.legalName,
  url: SITE_URL,
  telephone: business.phoneE164,
  email: business.email,
  vatID: `DK${business.cvr}`,
  address: {
    "@type": "PostalAddress",
    streetAddress: business.street,
    postalCode: business.postalCode,
    addressLocality: "Aarhus",
    addressCountry: business.country,
  },
  geo: { "@type": "GeoCoordinates", latitude: business.geo.lat, longitude: business.geo.lng },
  openingHoursSpecification: business.openingHours.map((o) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: o.days,
    opens: o.opens,
    closes: o.closes,
  })),
  // Lukkedage og særlige åbningstider de næste 120 dage (fra src/data/hours.ts)
  specialOpeningHoursSpecification: upcomingSpecial(120).filter((d) => !d.ask).map((d) => d.hours
    ? { "@type": "OpeningHoursSpecification", validFrom: d.date, validThrough: d.date, opens: d.hours.opens, closes: d.hours.closes }
    : { "@type": "OpeningHoursSpecification", validFrom: d.date, validThrough: d.date, opens: "00:00", closes: "00:00" }),
  foundingDate: "1887",
  image: `${SITE_URL}${STORE_PHOTO.src}`,
  sameAs: [business.instagram, business.facebook],
});
