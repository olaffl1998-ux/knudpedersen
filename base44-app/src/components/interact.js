/**
 * Diskrete effekter med musen (kun på computer, aldrig på Rolex-indhold):
 * - kort vipper let i 3D og får et lysskær, der følger musen
 * - ikoner trækkes en anelse mod musen (knapper står stille, så de reagerer med det samme)
 * - mørke sektioner får et blødt lys, der følger musen
 * Alt indhold er synligt hele tiden; effekterne lægger sig kun ovenpå.
 */
const TILT = ".card, .hp-jw__tile, .jw-type, .story-card, .ed-tile, .news-card, .cmp__media";
const MAG = ".icon-btn, .lang-switch";
const GLOW = ".section--dark, .site-footer, .wish-share";
const isRolex = (el) => !!el.closest(".rx, .rolex-banner, .rx-pos, [href^='/rolex'], .bs--rolex");
export function startInteract() {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches)
        return () => { };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        return () => { };
    let tiltEl = null;
    let magEl = null;
    let raf = 0;
    let last = null;
    const reset = (el, kind) => {
        if (!el)
            return;
        if (kind === "tilt") {
            el.style.removeProperty("--rx");
            el.style.removeProperty("--ry");
            el.classList.remove("fx-tilt");
        }
        else {
            el.style.removeProperty("--tx");
            el.style.removeProperty("--ty");
            el.classList.remove("fx-mag");
        }
    };
    const frame = () => {
        raf = 0;
        const e = last;
        if (!e)
            return;
        const t = e.target;
        if (!t || !t.closest)
            return;
        const tl = t.closest(TILT);
        const nextTilt = tl && !isRolex(tl) ? tl : null;
        if (nextTilt !== tiltEl) {
            reset(tiltEl, "tilt");
            tiltEl = nextTilt;
        }
        if (tiltEl) {
            const r = tiltEl.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
            tiltEl.classList.add("fx-tilt");
            tiltEl.style.setProperty("--rx", `${((0.5 - y) * 5).toFixed(2)}deg`);
            tiltEl.style.setProperty("--ry", `${((x - 0.5) * 6).toFixed(2)}deg`);
            tiltEl.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
            tiltEl.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
        }
        const mg = t.closest(MAG);
        const nextMag = mg && !isRolex(mg) && !mg.closest(".cmp-bar, .cookie") ? mg : null;
        if (nextMag !== magEl) {
            reset(magEl, "mag");
            magEl = nextMag;
        }
        if (magEl) {
            const r = magEl.getBoundingClientRect();
            const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
            magEl.classList.add("fx-mag");
            magEl.style.setProperty("--tx", `${(dx * 0.18).toFixed(1)}px`);
            magEl.style.setProperty("--ty", `${(dy * 0.28).toFixed(1)}px`);
        }
        const gl = t.closest(GLOW);
        if (gl && !isRolex(gl)) {
            const r = gl.getBoundingClientRect();
            gl.style.setProperty("--gx", `${e.clientX - r.left}px`);
            gl.style.setProperty("--gy", `${e.clientY - r.top}px`);
            gl.classList.add("fx-glow");
        }
    };
    const move = (e) => { last = e; if (!raf)
        raf = requestAnimationFrame(frame); };
    const leave = () => { reset(tiltEl, "tilt"); reset(magEl, "mag"); tiltEl = magEl = null; };
    document.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    window.addEventListener("scroll", leave, { passive: true });
    return () => {
        document.removeEventListener("pointermove", move);
        document.documentElement.removeEventListener("pointerleave", leave);
        window.removeEventListener("scroll", leave);
        cancelAnimationFrame(raf);
        leave();
    };
}
