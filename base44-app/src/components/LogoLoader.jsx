"use client";
import { useEffect, useState } from "react";
import { LOGO } from "@/lib/site";
import { LOGO_BOX, LOGO_EDGE, LOGO_LETTERS } from "@/data/logoPaths";
export default function LogoLoader({ size = "m", on = "light", text, delay = 300, en = false, progress }) {
    const [show, setShow] = useState(delay <= 0);
    const [slow, setSlow] = useState(false);
    useEffect(() => {
        const a = delay > 0 ? setTimeout(() => setShow(true), delay) : undefined;
        const b = setTimeout(() => setSlow(true), 10_000);
        return () => { clearTimeout(a); clearTimeout(b); };
    }, [delay]);
    return (<span className={`kpl kpl--${size}${on === "dark" ? " kpl--dark" : ""}`} role="status">
      {show && (<>
          <LogoMark on={on} loop/>
          <span className="kpl__t">
            <span>{text}</span>
            {progress && <span className="kpl__n">{progress.done} {en ? "of" : "af"} {progress.total} {progress.unit}</span>}
            {slow && <small>{en ? "This is taking a little longer than usual" : "Det tager lidt længere end normalt"}</small>}
          </span>
        </>)}
    </span>);
}
/** Selve skjoldet, der tegnes. loop: guldskær langs kanten, indtil handlingen er færdig */
export function LogoMark({ on = "light", loop = false }) {
    return (<span className="kpl__m" aria-hidden="true">
      <svg viewBox={LOGO_BOX} fill="none">
        <path className="kpl__edge" pathLength={1} d={LOGO_EDGE}/>
        {LOGO_LETTERS.map((d) => <path key={d.slice(0, 24)} className="kpl__let" pathLength={1} d={d}/>)}
        {loop && <path className="kpl__run" pathLength={1} d={LOGO_EDGE}/>}
      </svg>
            <img src={on === "dark" ? LOGO.light : LOGO.dark} width={LOGO.width} height={LOGO.height} alt=""/>
    </span>);
}
