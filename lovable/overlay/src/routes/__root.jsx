import { HeadContent, Outlet, Scripts, createRootRoute, redirect, useRouterState } from "@tanstack/react-router";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Chrome from "@/components/en/Chrome";
import HeaderEn from "@/components/en/HeaderEn";
import FooterEn from "@/components/en/FooterEn";
import { MobileBar, PreviewFlag, SkipLink } from "@/components/Shell";
import TestBesked from "@/components/TestBesked";
import Reveal from "@/components/Reveal";
import ScrollFX from "@/components/ScrollFX";
import { ConsentProvider, ConsentScripts } from "@/components/Consent";
import { JsonLd, storeJsonLd } from "@/components/Seo";
import NotFoundPage from "@/views/not-found";
import { hentIndhold, hentKatalog, hentNyeste, hentTest } from "@/lib/server-fns";
import { saetKatalog } from "@/data/katalog";
import { saetIndhold } from "@/data/indhold";
import Hoejtid from "@/hoejtid/Hoejtid";
import TopBesked from "@/components/TopBesked";
import { SHOW_PREVIEW_BANNER, business } from "@/lib/site";
import globalsCss from "@/styles/globals.css?url";
import rolexCss from "@/styles/rolex.css?url";

const FONTS = "/fonts/cormorant-garamond-wght-300-400-500-family-inter-wght-300-400-500.css"; // egen server, ikke Google (GDPR)

const EGEN_RAMME = /^\/(admin|besoeg|en\/visit-card)(\/|$)/;
const ADMIN = /^\/admin(\/|$)/;
/** Blev siden åbnet i admin? Så hentes den offentlige side fra serveren igen, så testsidens adgangskode altid kontrolleres */
const startetIAdmin = typeof window !== "undefined" && ADMIN.test(window.location.pathname);

export const Route = createRootRoute({
  beforeLoad: async ({ location }) => {
    // På serveren skal varerne være opdateret, før siden regner sin titel ud. Browseren får dem med i siden
    if (typeof window === "undefined" && !EGEN_RAMME.test(location.pathname)) {
      const [k, i] = await Promise.all([hentKatalog().catch(() => null), hentIndhold().catch(() => null)]);
      saetKatalog(k); saetIndhold(i);
      return { gammel: !!(k?.gammel || i?.gammel) };
    }
    if (startetIAdmin && !ADMIN.test(location.pathname)) throw redirect({ href: location.href, reloadDocument: true });
    return { gammel: false };
  },
  loader: async ({ location }) => {
    const egen = EGEN_RAMME.test(location.pathname);
    const [test, katalog, indhold] = await Promise.all([hentTest().catch(() => ({ til: true })), egen ? null : hentKatalog().catch(() => null), egen ? null : hentIndhold().catch(() => null)]);
    return { ...test, katalog, indhold };
  },
  staleTime: Infinity,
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
      { rel: "icon", href: "/favicon.ico?v=3", sizes: "16x16 24x24 32x32 48x48" },
      { rel: "icon", href: "/icon-kp-16.png", sizes: "16x16", type: "image/png" },
      { rel: "icon", href: "/icon-kp-32.png", sizes: "32x32", type: "image/png" },
      { rel: "icon", href: "/icon-kp-48.png", sizes: "48x48", type: "image/png" },
      { rel: "icon", href: "/icon-kp-96.png", sizes: "96x96", type: "image/png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png?v=3", sizes: "180x180" },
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

/** Billeder og skrifter gemmes i browseren (public/sw.js), når siden er færdig med at hente, så næste besøg er hurtigt */
function gemFiler() {
  if (!("serviceWorker" in navigator)) return undefined;
  const start = async () => {
    try {
      await navigator.serviceWorker.register("/sw.js");
      const sw = (await navigator.serviceWorker.ready).active;
      sw?.postMessage({ filer: performance.getEntriesByType("resource").map((x) => x.name).filter((x) => x.startsWith(window.location.origin)) });
    } catch { /* privat vindue eller slået fra: siden virker uden */ }
  };
  let ur;
  const klar = () => { ur = setTimeout(start, 1500); };
  if (document.readyState === "complete") klar(); else window.addEventListener("load", klar, { once: true });
  return () => { clearTimeout(ur); window.removeEventListener("load", klar); };
}

function RootComponent() {
  const [queryClient] = useState(() => new QueryClient());
  // Admin og kundernes besøgskort har deres egen ramme: ingen sidehoved, sidefod, cookieboks, målescripts eller effekter
  const admin = useRouterState({ select: (s) => EGEN_RAMME.test(s.location.pathname) });
  // Et link til ny adgangskode, der lander på forsiden, sendes til den rigtige side
  useEffect(() => { if (!admin && window.location.hash.includes("type=recovery")) window.location.replace(`/admin/ny-adgangskode${window.location.hash}`); }, [admin]);
  useEffect(gemFiler, []);
  const hentetData = Route.useLoaderData();
  // Viste serveren det, den huskede? Så spørges der én gang, om noget er ændret, og kun da tegnes siden igen
  const [ny, setNy] = useState(null);
  const gammel = !admin && !!(hentetData?.katalog?.gammel || hentetData?.indhold?.gammel);
  useEffect(() => {
    if (!gammel) return;
    hentNyeste({ data: { k: hentetData.katalog?.v ?? "", i: hentetData.indhold?.v ?? "" } }).then((n) => n && setNy(n)).catch(() => null);
  }, [gammel, hentetData]);
  const data = ny ? { ...hentetData, ...ny } : hentetData;
  saetKatalog(data?.katalog); // før siderne vises, så server og browser viser det samme
  saetIndhold(data?.indhold);
  const test = data?.til !== false;
  if (admin) return <QueryClientProvider client={queryClient}><main id="indhold"><Outlet /></main>{test && <TestBesked />}</QueryClientProvider>;
  return (
    <QueryClientProvider key={ny ? "ny" : "foerste"} client={queryClient}>
      <SkipLink />
      <ConsentProvider>
        {SHOW_PREVIEW_BANNER && <PreviewFlag />}
        <TopBesked />
        <Chrome da={<Header />} en={<HeaderEn />} />
        <main id="indhold">
          <Outlet />
        </main>
        <Chrome da={<Footer />} en={<FooterEn />} />
        <MobileBar phone={business.phone} tel={business.phoneE164} />
        {test && <TestBesked />}
        <ConsentScripts />
        <Reveal />
        <ScrollFX />
        <Hoejtid valg={data?.indhold?.hoejtid} til={data?.indhold?.hoejtid_e} />
      </ConsentProvider>
      <JsonLd data={storeJsonLd()} />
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
