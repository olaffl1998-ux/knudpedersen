import { HeadContent, Outlet, Scripts, createRootRoute, useRouterState } from "@tanstack/react-router";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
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
      { rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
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
  const [queryClient] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={queryClient}>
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
      <JsonLd data={storeJsonLd} />
    </QueryClientProvider>
  );
}

function RootDocument({ children }) {
  // De engelske sider (/en) får lang="en"
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <html lang={path.startsWith("/en") ? "en" : "da"}>
      <head>
        <HeadContent />
      </head>
      <body data-react-root="true">
        {children}
        <Scripts />
      </body>
    </html>
  );
}
