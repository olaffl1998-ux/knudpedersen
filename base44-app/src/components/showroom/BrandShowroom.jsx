"use client";
import Link from "@/lib/next/link";
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { showroomBrands, zoneLabels } from "@/data/brands";
import { layout } from "./geometry";
// 3D-scenen hentes som en separat pakke, så resten af forsiden ikke venter på den
const ShowroomScene = lazy(() => import("./ShowroomScene"));
const ZONES = ["rolex-tudor", "ure", "smykker"];
function hasWebGL() {
    try {
        const c = document.createElement("canvas");
        return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
    }
    catch {
        return false;
    }
}
/** 2D-visningen: Rolex- og Tudor-plaketter øverst, derefter ure og smykker i et grid */
function BrandList({ plaque }) {
    return (<div className="showroom__list">
      <ul className="brand-official">
        <li><Link href="/rolex/discover" aria-label="Rolex, officiel forhandler"><img src={plaque} alt="Officiel Rolex-forhandler" width={120} height={60}/></Link></li>
        <li><Link href="/maerker/tudor" className="brand-official__tudor"><strong>Tudor</strong><small>Officiel forhandler</small></Link></li>
      </ul>
      {["ure", "smykker"].map((z) => (<div key={z} className="brand-group">
          <span className="label">{zoneLabels[z]}</span>
          <ul className="hp-brand-grid">
            {showroomBrands.filter((b) => b.zone === z).map((b) => (<li key={b.slug}><Link href={b.href}><span className="bn">{b.name}</span><span className="ba" aria-hidden="true">→</span></Link></li>))}
          </ul>
        </div>))}
    </div>);
}
export default function BrandShowroom({ plaque }) {
    const brands = showroomBrands;
    const { slots, zoneAngles } = useMemo(() => layout(brands), [brands]);
    const ring = useMemo(() => slots.map((s) => s.index), [slots]);
    const [mode, setMode] = useState("loading");
    const [calm, setCalm] = useState(false);
    const [can3d, setCan3d] = useState(false);
    const [ready, setReady] = useState(false);
    const [active, setActive] = useState(null);
    const [hover, setHover] = useState(null);
    const [lookAngle, setLookAngle] = useState(null);
    const [mobile, setMobile] = useState(false);
    const [current, setCurrent] = useState(ring[0] ?? 0);
    // Sand, når man selv går rundt med pilene: så stopper den automatiske rundtur
    const [manual, setManual] = useState(false);
    // Scenen tegnes kun, når den er på skærmen, så resten af siden scroller glat og batteriet spares
    const [onScreen, setOnScreen] = useState(true);
    // 3D-pakken (ca. 1 MB) hentes lige efter, at forsiden er vist (eller før, hvis man scroller derned), så forsiden åbner med det samme
    const [near, setNear] = useState(false);
    const stage = useRef(null);
    const touchX = useRef(null);
    // Start med det samme: tjek WebGL og reduceret bevægelse, ellers vis listen
    useEffect(() => {
        // Altid 3D-butikken. Kun hvis browseren slet ikke kan vise 3D, vises mærkerne som liste.
        // Har man slået animationer fra, står kameraet stille, indtil man selv går rundt.
        setCalm(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
        const ok = hasWebGL();
        setCan3d(ok);
        setMobile(window.matchMedia("(max-width: 767px)").matches);
        setMode(ok ? "3d" : "list");
    }, []);
    useEffect(() => {
        const el = stage.current;
        if (!el)
            return;
        if (!("IntersectionObserver" in window)) {
            setNear(true);
            return;
        }
        // Hentes også i baggrunden kort efter, at siden er vist, så intet dukker op ved scroll
        const w = window;
        const bg = () => window.setTimeout(() => (w.requestIdleCallback ? w.requestIdleCallback(() => setNear(true), { timeout: 2000 }) : setNear(true)), 1200);
        if (document.readyState === "complete")
            bg();
        else
            window.addEventListener("load", bg, { once: true });
        const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) {
            setNear(true);
            io.disconnect();
        } }, { rootMargin: "700px 0px" });
        io.observe(el);
        return () => io.disconnect();
    }, [mode]);
    useEffect(() => {
        const el = stage.current;
        if (!el || !("IntersectionObserver" in window))
            return;
        const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { rootMargin: "200px 0px" });
        io.observe(el);
        return () => io.disconnect();
    }, [mode]);
    const open = useCallback((i) => {
        setActive(i);
        setCurrent(i);
        // Mobil: sørg for at hele scenen og bottom sheet'et er synligt
        if (window.matchMedia("(max-width: 767px)").matches)
            stage.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, []);
    const close = useCallback(() => {
        setActive((a) => {
            if (a != null) {
                const s = slots.find((x) => x.index === a);
                if (s)
                    setLookAngle(s.angle);
            }
            return null;
        });
    }, [slots]);
    const step = useCallback((d) => {
        const from = active ?? current;
        const k = ring.indexOf(from);
        const next = ring[(k + d + ring.length) % ring.length];
        if (active != null)
            open(next);
        else
            setCurrent(next);
    }, [active, current, ring, open]);
    /** Gå til næste eller forrige vitrine (computer): kameraet går roligt derhen og bliver stående */
    const walk = useCallback((d) => {
        if (active != null) {
            step(d);
            return;
        }
        const k = ring.indexOf(current);
        const next = ring[(k + d + ring.length) % ring.length];
        const s = slots.find((x) => x.index === next);
        setCurrent(next);
        setManual(true);
        if (s)
            setLookAngle(s.angle + Math.random() * 1e-6);
    }, [active, current, ring, slots, step]);
    useEffect(() => {
        if (mobile || active != null || !onScreen || !ready)
            return;
        const k = (e) => {
            const t = e.target;
            if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName))
                return;
            if (e.key === "ArrowRight") {
                e.preventDefault();
                walk(1);
            }
            if (e.key === "ArrowLeft") {
                e.preventDefault();
                walk(-1);
            }
            if (e.key === "Enter" && manual && document.activeElement === document.body)
                open(current);
        };
        window.addEventListener("keydown", k);
        return () => window.removeEventListener("keydown", k);
    }, [mobile, active, onScreen, ready, walk, manual, open, current]);
    const goZone = (z) => {
        setActive(null);
        setLookAngle(zoneAngles[z] + Math.random() * 1e-6);
        setManual(true);
        if (mobile) {
            const first = slots.find((s) => s.brand.zone === z);
            if (first)
                setCurrent(first.index);
        }
    };
    useEffect(() => {
        if (active == null)
            return;
        const k = (e) => {
            if (e.key === "Escape")
                close();
            if (e.key === "ArrowRight")
                step(1);
            if (e.key === "ArrowLeft")
                step(-1);
        };
        window.addEventListener("keydown", k);
        return () => window.removeEventListener("keydown", k);
    }, [active, close, step]);
    const b = active != null ? brands[active] : null;
    const count = brands.length;
    return (<section className="hp-section showroom" aria-labelledby="maerker-h">
      <div className="container">
        <div className="hp-head hp-head--center">
          <span className="label">Mærker</span>
          <h2 id="maerker-h">{count} mærker under ét tag</h2>
          <p className="showroom__intro">Gå på opdagelse i vores vitriner – klik på et mærke for at se mere.</p>
          <Link className="link-arrow" href="/maerker">Alle mærker</Link>
        </div>
      </div>

      {mode !== "list" && (<div className={`showroom__stage${ready ? " is-ready" : ""}${b ? " has-panel" : ""}`} ref={stage} onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }} onTouchEnd={(e) => {
                if (!mobile || touchX.current == null || active != null)
                    return;
                const dx = e.changedTouches[0].clientX - touchX.current;
                if (Math.abs(dx) > 40)
                    step(dx < 0 ? 1 : -1);
                touchX.current = null;
            }}>
          {can3d && near && (<Suspense fallback={null}>
              <ShowroomScene brands={brands} active={active} hover={hover ?? (manual && !mobile ? current : null)} lookAngle={lookAngle} mobile={mobile} current={current} paused={!onScreen && ready} calm={calm || manual} onHover={setHover} onSelect={open} onReady={() => setReady(true)}/>
            </Suspense>)}
          {!ready && <div className="showroom__loader" role="status"><span className="sr-only">Indlæser showroom</span><i /></div>}

          {/* Mærkerne som rigtig HTML: kan nås med tastaturet og findes af søgemaskiner */}
          <ul className="showroom__keys" aria-label="Mærker i showroomet">
            {slots.map((s) => (<li key={s.brand.slug}>
                <button type="button" aria-label={`${s.brand.name}, ${zoneLabels[s.brand.zone]}. Åbn vitrinen`} onFocus={() => { setHover(s.index); if (active == null) {
                setLookAngle(s.angle);
                setCurrent(s.index);
            } }} onBlur={() => setHover(null)} onClick={() => open(s.index)}>{s.brand.name}</button>
              </li>))}
          </ul>

          {mobile && active == null && ready && (<div className="showroom__swipe">
              <button type="button" onClick={() => step(-1)} aria-label="Forrige mærke">←</button>
              <button type="button" className="showroom__current" onClick={() => open(current)}>{brands[current]?.name}<small>Tryk for at se mere</small></button>
              <button type="button" onClick={() => step(1)} aria-label="Næste mærke">→</button>
            </div>)}

          {!mobile && active == null && ready && (<div className="showroom__walk">
              <button type="button" onClick={() => walk(-1)} aria-label="Gå til forrige vitrine">←</button>
              <button type="button" className="showroom__walk-now" onClick={() => (manual ? open(current) : walk(0))}>
                {manual ? <>{brands[current]?.name}<small>Klik for at se mere</small></> : <>Gå selv rundt<small>Brug pilene, piletasterne eller træk</small></>}
              </button>
              <button type="button" onClick={() => walk(1)} aria-label="Gå til næste vitrine">→</button>
            </div>)}

          <aside className={`showroom__panel${b ? " is-open" : ""}`} aria-hidden={!b} aria-label={b ? `Om ${b.name}` : undefined}>
            {b && (<>
                <button type="button" className="showroom__close" onClick={close}>Luk <span aria-hidden="true">✕</span></button>
                <span className="label">{zoneLabels[b.zone]}</span>
                <h3>{b.name}</h3>
                {b.official && <p className="showroom__official">Officiel forhandler</p>}
                <p>{b.description}</p>
                {b.product && <p className="showroom__product"><small>I vitrinen</small>{b.product}</p>}
                <div className="hp-actions">
                  <Link className="btn" href={b.href}>Se alle {b.name}</Link>
                  <Link className="link-arrow" href={`/book-tid?maerke=${b.slug}`}>Book tid i butikken</Link>
                </div>
                <div className="showroom__arrows">
                  <button type="button" onClick={() => step(-1)} aria-label="Forrige mærke">←</button>
                  <button type="button" onClick={() => step(1)} aria-label="Næste mærke">→</button>
                </div>
              </>)}
          </aside>

          <div className="showroom__bar">
            <nav aria-label="Zoner">
              {ZONES.map((z, i) => (<span key={z}>{i > 0 && <i aria-hidden="true">·</i>}<button type="button" onClick={() => goZone(z)}>{zoneLabels[z]}</button></span>))}
            </nav>
          </div>
        </div>)}

      {mode === "list" && (<div className="container">
          <BrandList plaque={plaque}/>
        </div>)}
    </section>);
}
