"use client";
import Link from "@/lib/next/link";
import { useEffect, useRef, useState } from "react";
import { useEn } from "@/lib/useEn";
const DURATION = 7000;
/** Link til kampagnen. Ligger uden for komponenten, så billederne ikke bygges om ved hvert skift (ellers ingen animation) */
function Cta({ c, children, className, tabIndex }) {
    return c.external
        ? <a href={c.href} className={className} target="_blank" rel="noopener" tabIndex={tabIndex}>{children}</a>
        : <Link href={c.href} className={className} tabIndex={tabIndex}>{children}</Link>;
}
/** Forsidens hero i fuld bredde: mærkernes officielle kampagnebilleder, der skifter roligt.
    Teksten står under billedet, så mærkernes egne logoer og billeder forbliver uberørte. */
/** Mindre WebP-udgaver af kampagnebillederne (lavet af scripts i public/billeder/pics/_thumbs) */
function webp(src) {
    if (!src.startsWith("/billeder/pics/_thumbs/") || !src.endsWith(".jpg"))
        return "";
    const base = src.slice(0, -4);
    return src.includes(".w2400") ? `${base}.1280.webp 1280w, ${base}.1920.webp 1920w` : `${base}.webp`;
}
export default function CampaignHero({ slides }) {
    const en = useEn();
    const [i, setI] = useState(0);
    // Det forrige billede bliver liggende fuldt synligt under det nye, så overgangen aldrig "dykker" gennem baggrunden
    const [prev, setPrev] = useState(-1);
    const go = (k) => setI((cur) => { if (k !== cur)
        setPrev(cur); return k; });
    // Pause, når man bruger tastaturet inde i slideshowet, når man trykker på pauseknappen, og fra start
    // for brugere, der har valgt reduceret bevægelse (de kan selv starte det med knappen)
    const [paused, setPaused] = useState(false);
    const [stopped, setStopped] = useState(false);
    useEffect(() => {
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
        if (mq.matches)
            setStopped(true);
        const on = (e) => { if (e.matches)
            setStopped(true); };
        mq.addEventListener("change", on);
        return () => mq.removeEventListener("change", on);
    }, []);
    // De øvrige kampagnebilleder hentes først, når resten af siden er indlæst
    const [later, setLater] = useState(false);
    useEffect(() => {
        const go = () => window.setTimeout(() => setLater(true), 200);
        if (document.readyState === "complete")
            go();
        else
            window.addEventListener("load", go, { once: true });
        return () => window.removeEventListener("load", go);
    }, []);
    const n = slides.length;
    const root = useRef(null);
    // Overgang fra billedet ovenover: vi aflæser farven i bunden af billedet over heroen og lader toppen af
    // kampagnebillederne glide ud fra netop den farve. Billedet ovenover (Rolex) bliver ikke ændret.
    useEffect(() => {
        const el = root.current;
        let prevEl = el?.previousElementSibling ?? null;
        while (prevEl && !prevEl.querySelector("img"))
            prevEl = prevEl.previousElementSibling;
        const above = prevEl?.querySelector("img");
        if (!el || !above)
            return;
        const sample = () => {
            try {
                const w = 48, h = 6;
                const c = document.createElement("canvas");
                c.width = w;
                c.height = h;
                const ctx = c.getContext("2d", { willReadFrequently: true });
                if (!ctx || !above.naturalWidth)
                    return;
                const sh = Math.max(1, Math.round(above.naturalHeight * 0.03));
                ctx.drawImage(above, 0, above.naturalHeight - sh, above.naturalWidth, sh, 0, 0, w, h);
                const d = ctx.getImageData(0, 0, w, h).data;
                let r = 0, g = 0, b = 0;
                for (let k = 0; k < d.length; k += 4) {
                    r += d[k];
                    g += d[k + 1];
                    b += d[k + 2];
                }
                const px = d.length / 4;
                el.style.setProperty("--cx-blend", `rgb(${Math.round(r / px)} ${Math.round(g / px)} ${Math.round(b / px)})`);
            }
            catch { /* billedet kan ikke aflæses: ingen overgang */ }
        };
        if (above.complete)
            sample();
        else
            above.addEventListener("load", sample, { once: true });
        const mq = window.matchMedia("(max-width: 767px)");
        const again = () => (above.complete ? sample() : above.addEventListener("load", sample, { once: true }));
        mq.addEventListener("change", again);
        return () => { above.removeEventListener("load", sample); mq.removeEventListener("change", again); };
    }, []);
    useEffect(() => {
        if (paused || stopped || n < 2)
            return;
        const t = setTimeout(() => go((i + 1) % n), DURATION);
        return () => clearTimeout(t);
    }, [i, paused, stopped, n]);
    const s = slides[i];
    return (<section ref={root} className={`cx${paused || stopped ? " is-paused" : ""}`} aria-roledescription={en ? "carousel" : "karrusel"} aria-label={en ? "Campaigns from our brands" : "Kampagner fra vores mærker"} onFocus={(e) => { if (e.target.matches(":focus-visible"))
        setPaused(true); }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget))
        setPaused(false); }}>
      <div className="cx__stage">
        {slides.map((c, k) => (<Cta key={c.desktop} c={c} className={`cx__slide${k === i ? " is-on" : k === prev ? " is-prev" : ""}${prev < 0 ? " is-still" : ""}`} tabIndex={k === i ? 0 : -1}>
            {k === 0 || later ? (<picture>
                {webp(c.mobile) && <source media="(max-width: 767px)" type="image/webp" srcSet={webp(c.mobile)}/>}
                <source media="(max-width: 767px)" srcSet={c.mobile}/>
                {webp(c.desktop) && <source type="image/webp" srcSet={webp(c.desktop)} sizes="100vw"/>}
                                <img src={c.desktop} alt={`${c.brand}: ${c.title}`} loading="eager" fetchPriority={k === 0 ? "high" : "low"} decoding={k === 0 ? "sync" : "async"}/>
              </picture>) : <span className="cx__wait" aria-hidden="true"/>}
          </Cta>))}
      </div>
      <div className="cx__cap" aria-live={paused || stopped ? "polite" : "off"}>
        <small key={`b${i}`}>{s.brand}</small>
        <h2 key={`t${i}`}>{s.title}</h2>
        <Cta c={s} className="cx__link">{en ? "Discover" : "Opdag"}</Cta>
      </div>
      {n > 1 && (<div className="cx__dots">
          {slides.map((c, k) => (<button key={c.desktop} type="button" className={k === i ? "is-on" : ""} onClick={() => go(k)} aria-label={`${en ? "Show" : "Vis"} ${c.brand}`} aria-current={k === i || undefined}>
              <span style={k === i ? { animationDuration: `${DURATION}ms` } : undefined}/>
            </button>))}
          <button type="button" className="cx__pause" onClick={() => setStopped((v) => !v)} aria-label={stopped ? (en ? "Play the slideshow" : "Afspil kampagnerne") : (en ? "Pause the slideshow" : "Sæt kampagnerne på pause")}>
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">{stopped ? <path d="M4 2.5v11l9-5.5z" fill="currentColor"/> : <path d="M4 2.5h3v11H4zM9 2.5h3v11H9z" fill="currentColor"/>}</svg>
          </button>
        </div>)}
    </section>);
}
