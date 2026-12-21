"use client";

import { usePathname } from "next/navigation";

/** true på de engelske sider (/en/…). Bruges af fælles klientkomponenter (knapper, filtre, cookieboks) */
export function useEn() {
  return (usePathname() || "/").startsWith("/en");
}
