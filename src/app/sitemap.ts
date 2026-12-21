import type { MetadataRoute } from "next";
import { sitemapEntries } from "@/lib/sitemapPaths";

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries().map((e) => ({ url: e.url, changeFrequency: "weekly", ...(e.alternates ? { alternates: { languages: e.alternates } } : {}) }));
}
