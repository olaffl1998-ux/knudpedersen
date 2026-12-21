/** Læser en kort besked op for skærmlæsere (én fælles, usynlig boks) */
export function announce(text) {
    if (typeof document === "undefined")
        return;
    let el = document.getElementById("kp-announce");
    if (!el) {
        el = document.createElement("div");
        el.id = "kp-announce";
        el.className = "sr-only";
        el.setAttribute("role", "status");
        el.setAttribute("aria-live", "polite");
        document.body.appendChild(el);
    }
    const box = el;
    box.textContent = "";
    setTimeout(() => { box.textContent = text; }, 60);
}
