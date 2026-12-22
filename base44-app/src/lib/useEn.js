"use client";
import { usePathname } from "@/lib/next/navigation";
/** Forhåndsvisningen i admin har ikke /en i adressen og vælger selv sprog */
let valgt = null;
export const vaelgEn = (en) => { valgt = en; };
/** true på de engelske sider (/en/…). Bruges af fælles klientkomponenter (knapper, filtre, cookieboks) */
export function useEn() {
    const path = usePathname() || "/";
    return valgt ?? path.startsWith("/en");
}
