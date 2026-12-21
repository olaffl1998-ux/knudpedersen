"use client";
import { useEffect, useState } from "react";
import { useEn } from "@/lib/useEn";
export default function BackToTop() {
    const [on, setOn] = useState(false);
    const en = useEn();
    useEffect(() => {
        const f = () => setOn(window.scrollY > 800);
        window.addEventListener("scroll", f, { passive: true });
        return () => window.removeEventListener("scroll", f);
    }, []);
    return (<button type="button" className={`back-to-top${on ? " is-visible" : ""}`} aria-label={en ? "Back to top" : "Tilbage til toppen"} tabIndex={on ? 0 : -1} onClick={() => window.scrollTo({ top: 0 })}>↑</button>);
}
