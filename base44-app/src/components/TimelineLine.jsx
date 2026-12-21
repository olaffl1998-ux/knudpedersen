"use client";
import { useEffect, useRef } from "react";
/**
 * Levende tidslinje: en guldstreg følger scroll gennem årstallene i listen lige før komponenten.
 * Overtager aldrig scroll. Uden JavaScript eller ved reduceret bevægelse vises alt indhold med det samme og uden effekt.
 */
export default function TimelineLine() {
    const ref = useRef(null);
    useEffect(() => {
        const list = ref.current?.previousElementSibling;
        if (!list || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
            return;
        const items = Array.from(list.children);
        let raf = 0;
        const draw = () => {
            raf = 0;
            const vh = window.innerHeight, r = list.getBoundingClientRect();
            if (r.bottom < -vh || r.top > vh * 2)
                return;
            // Vandret på computer (alle årstal på én række), ellers lodret
            const across = items.length > 1 && Math.abs(items[0].getBoundingClientRect().top - items[1].getBoundingClientRect().top) < 4;
            // Vandret: fra listen kommer til syne, til dens top er 30 % nede på skærmen
            const p = across ? ((vh * 0.88 - r.top) / (vh * 0.58)) * items.length : 0;
            let now = -1;
            items.forEach((el, i) => {
                const b = el.getBoundingClientRect();
                const f = Math.max(0, Math.min(1, across ? p - i : (vh * 0.62 - b.top) / b.height));
                el.style.setProperty("--f", f.toFixed(3));
                el.classList.toggle("is-in", f > 0);
                if (f > 0)
                    now = i;
            });
            items.forEach((el, i) => el.classList.toggle("is-now", i === now));
        };
        const on = () => { raf ||= requestAnimationFrame(draw); };
        draw();
        list.classList.add("tl-on");
        window.addEventListener("scroll", on, { passive: true });
        window.addEventListener("resize", on);
        return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); list.classList.remove("tl-on"); };
    }, []);
    return <span ref={ref} hidden/>;
}
