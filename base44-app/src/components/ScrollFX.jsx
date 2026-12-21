"use client";
import { usePathname } from "@/lib/next/navigation";
import { useEffect, useRef } from "react";
import { startInteract } from "./interact";
/** Tynd messinglinje øverst, der viser hvor langt man er på siden, og en blød overgang mellem sider (ikke på Rolex-siderne). */
export default function ScrollFX() {
    const path = usePathname() || "/";
    const first = useRef(true);
    const bar = useRef(null);
    // Mus-effekterne (3D-vip, magnet og lys) er slået fra: få, rolige animationer (Trin 5)
    void startInteract;
    // Ny side starter altid i toppen (med det samme, uden glidende scroll).
    // Ved tilbage/frem-knapperne beholder browseren den tidligere position.
    const popped = useRef(false);
    const firstNav = useRef(true);
    useEffect(() => {
        const on = () => { popped.current = true; };
        window.addEventListener("popstate", on);
        return () => window.removeEventListener("popstate", on);
    }, []);
    useEffect(() => {
        if (firstNav.current) {
            firstNav.current = false;
            return;
        }
        if (popped.current) {
            popped.current = false;
            return;
        }
        if (window.location.hash)
            return;
        const html = document.documentElement;
        const top = () => { html.style.scrollBehavior = "auto"; window.scrollTo(0, 0); };
        top();
        const raf = requestAnimationFrame(top);
        const t = window.setTimeout(() => { top(); html.style.scrollBehavior = ""; }, 120);
        return () => { cancelAnimationFrame(raf); window.clearTimeout(t); html.style.scrollBehavior = ""; };
    }, [path]);
    // Billeder længere nede hentes i baggrunden lige efter, at siden er vist,
    // så de allerede er klar, når man scroller ned til dem
    useEffect(() => {
        let mo = null;
        let t = 0;
        const warm = (root) => {
            root.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = "eager"; });
        };
        const start = () => {
            warm(document);
            mo = new MutationObserver((list) => {
                for (const m of list)
                    m.addedNodes.forEach((n) => {
                        if (n instanceof HTMLImageElement && n.loading === "lazy")
                            n.loading = "eager";
                        else if (n instanceof Element)
                            warm(n);
                    });
            });
            mo.observe(document.body, { childList: true, subtree: true });
        };
        const later = () => { t = window.setTimeout(start, 300); };
        if (document.readyState === "complete")
            later();
        else
            window.addEventListener("load", later, { once: true });
        return () => { window.removeEventListener("load", later); window.clearTimeout(t); mo?.disconnect(); };
    }, []);
    useEffect(() => {
        let raf = 0;
        const on = () => {
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(() => {
                const h = document.documentElement.scrollHeight - window.innerHeight;
                bar.current?.style.setProperty("--sp", String(h > 0 ? Math.min(1, window.scrollY / h) : 0));
            });
        };
        on();
        window.addEventListener("scroll", on, { passive: true });
        window.addEventListener("resize", on);
        return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
    }, []);
    useEffect(() => {
        if (first.current) {
            first.current = false;
            return;
        }
        if (path.startsWith("/rolex") || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
            return;
        const main = document.getElementById("indhold");
        if (!main)
            return;
        main.classList.remove("pg-in");
        void main.offsetWidth;
        main.classList.add("pg-in");
        const t = window.setTimeout(() => main.classList.remove("pg-in"), 900);
        return () => window.clearTimeout(t);
    }, [path]);
    return <div ref={bar} className="scroll-bar" aria-hidden="true"/>;
}
