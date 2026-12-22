"use client";

import { usePathname } from "next/navigation";

/** Forhåndsvisningen i admin har ikke /en i adressen og vælger selv sprog */
let valgt: boolean | null = null;
export const vaelgEn = (en: boolean | null) => { valgt = en; };

/** true på de engelske sider (/en/…). Bruges af fælles klientkomponenter (knapper, filtre, cookieboks) */
export function useEn() {
  const path = usePathname() || "/";
  return valgt ?? path.startsWith("/en");
}
