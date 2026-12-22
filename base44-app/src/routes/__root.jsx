import { HeadContent, Outlet, Scripts, createRootRoute, useRouterState } from "@tanstack/react-router";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { AuthProvider } from "@/lib/AuthContext";
import { Base44Scripts } from "base44:document";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Chrome from "@/components/en/Chrome";
import HeaderEn from "@/components/en/HeaderEn";
import FooterEn from "@/components/en/FooterEn";
import { MobileBar, PreviewFlag, SkipLink } from "@/components/Shell";
import Reveal from "@/components/Reveal";
import ScrollFX from "@/components/ScrollFX";
import { ConsentProvider, ConsentScripts } from "@/components/Consent";
import { JsonLd, storeJsonLd } from "@/components/Seo";
import NotFoundPage from "@/views/not-found";
import { SHOW_PREVIEW_BANNER, business } from "@/lib/site";
import globalsCss from "@/styles/globals.css?url";
import rolexCss from "@/styles/rolex.css?url";

const TAILWIND_PREVIEW_FIX = "if(window.tailwind){window.tailwind.config={corePlugins:{preflight:false,container:false}}}";

const FONTS = "/fonts/cormorant-garamond-wght-300-400-500-family-inter-wght-300-400-500.css"; // egen server, ikke Google (GDPR)

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#F6F1EA" },
      { title: "Knud Pedersen – Ure og smykker i Aarhus | Officiel Rolex-forhandler" },
      {
        name: "description",
        content: "Ure og smykker på Skt. Clemens Torv i Aarhus. Officiel Rolex-forhandler og forhandler af Tudor, Omega, Chopard og flere. Book tid eller service.",
      },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "da_DK" },
      { property: "og:site_name", content: "Knud Pedersen" },
    ],
    links: [
      { rel: "icon", href: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { rel: "icon", href: "/icon-16.png", sizes: "16x16", type: "image/png" },
      { rel: "icon", href: "/icon-32.png", sizes: "32x32", type: "image/png" },
      { rel: "icon", href: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
      { rel: "manifest", href: "/site.webmanifest" },
      { rel: "stylesheet", href: FONTS },
      { rel: "stylesheet", href: globalsCss },
      { rel: "stylesheet", href: rolexCss },
    ],
  }),
  errorComponent: DefaultCatchBoundary,
  notFoundComponent: () => <NotFoundPage />,
  shellComponent: RootDocument,
  component: RootComponent,
});

function RootComponent() {
  return (
    <AuthProvider>
      <SkipLink />
      <ConsentProvider>
        {SHOW_PREVIEW_BANNER && <PreviewFlag />}
        <Chrome da={<Header />} en={<HeaderEn />} />
        <main id="indhold">
          <Outlet />
        </main>
        <Chrome da={<Footer />} en={<FooterEn />} />
        <MobileBar phone={business.phone} tel={business.phoneE164} />
        <ConsentScripts />
        <Reveal />
        <ScrollFX />
      </ConsentProvider>
      <JsonLd data={storeJsonLd()} />
    </AuthProvider>
  );
}

function RootDocument({ children }) {
  // Sidens sprog sættes allerede på serveren, så skærmlæsere læser engelske sider på engelsk
  const isEn = useRouterState({ select: (s) => s.location.pathname.startsWith("/en") });
  return (
    <html lang={isEn ? "en" : "da"}>
      <head>
        <HeadContent />
      </head>
      <body data-react-root="true">
        {children}
        <Base44Scripts />
        {/* Base44's forhåndsvisning indlæser Tailwind til visuel redigering. Dens nulstilling (preflight) og
            .container må ikke overskrive sidens eget design. Gælder kun i editoren, ikke på den udgivne side. */}
        <script dangerouslySetInnerHTML={{ __html: TAILWIND_PREVIEW_FIX }} />
        <Scripts />
      </body>
    </html>
  );
}
