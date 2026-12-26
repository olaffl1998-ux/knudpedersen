import { Link as RouterLink, useRouterState } from "@tanstack/react-router";
import { forwardRef } from "react";

/**
 * Erstatning for next/link. Interne stier går gennem routerens Link (også med ?forespørgsel),
 * så siden skifter med det samme uden at hele appen genindlæses. Siden hentes allerede,
 * når musen holdes over linket. tel:, mailto: og eksterne adresser er et almindeligt <a>.
 * Et link med forespørgsel til den side, man allerede står på, laver en fuld indlæsning,
 * fordi siderne læser forespørgslen, når de åbnes.
 */
// Uden "exact" ville fx "Alle ure" også stå som valgt på /ure/dameure
const AKTIV = { exact: true, includeSearch: false, includeHash: true };
const Link = forwardRef(function Link({ href, prefetch, scroll, replace, children, ...rest }, ref) {
  const h = typeof href === "string" ? href : String(href ?? "");
  const here = useRouterState({ select: (s) => s.location.pathname });
  if (!h.startsWith("/") || h.startsWith("//")) {
    return <a ref={ref} href={h} {...rest}>{children}</a>;
  }
  const [beforeHash, hash] = h.split("#");
  const [to, query] = beforeHash.split("?");
  if (query && (to || "/") === here) {
    return <a ref={ref} href={h} {...rest}>{children}</a>;
  }
  const search = query ? Object.fromEntries(new URLSearchParams(query)) : undefined;
  return (
    <RouterLink ref={ref} to={to || "/"} search={search} hash={hash} replace={replace} resetScroll={scroll !== false} preload={prefetch === false ? false : "intent"} activeProps={{}} activeOptions={AKTIV} {...rest}>
      {children}
    </RouterLink>
  );
});

export default Link;
