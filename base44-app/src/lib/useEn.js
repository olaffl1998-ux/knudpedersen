"use client";
import { usePathname } from "@/lib/next/navigation";
/** true på de engelske sider (/en/…). Bruges af fælles klientkomponenter (knapper, filtre, cookieboks) */
export function useEn() {
    return (usePathname() || "/").startsWith("/en");
}
