"use client";
import { usePathname } from "@/lib/next/navigation";
import { topbesked } from "@/data/indhold";
import { useEn } from "@/lib/useEn";
/** Kort besked øverst på siden, fx "Julelukket 24.–26. december". Skrives i admin og forsvinder selv efter slutdatoen.
    Vises ikke på Rolex-siderne, fordi ændringer dér kræver godkendelse. */
export default function TopBesked() {
    const en = useEn();
    const path = usePathname() || "/";
    const b = /^\/rolex(\/|-|$)/.test(path) ? null : topbesked(en);
    if (!b)
        return null;
    return <p className="topbesked" role="note" lang={b.dansk ? "da" : undefined}>{b.tekst}</p>;
}
