import { createFileRoute } from "@tanstack/react-router";
import { sitemapEntries } from "@/lib/sitemapPaths";

function sitemap() {
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const alt = (a) => (a ? Object.entries(a).map(([l, u]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${esc(u)}"/>`).join("") : "");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${sitemapEntries()
    .map((e) => `  <url><loc>${esc(e.url)}</loc>${alt(e.alternates)}<changefreq>weekly</changefreq></url>`)
    .join("\n")}\n</urlset>\n`;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () => new Response(sitemap(), { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } }),
    },
  },
});
