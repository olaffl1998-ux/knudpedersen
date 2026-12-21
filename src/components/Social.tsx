"use client";

import { useEffect } from "react";
import { useConsent } from "./Consent";
import { useEn } from "@/lib/useEn";
import { business } from "@/lib/site";

/** Instagram-opslag til feedet på forsiden (fulde links til opslag, fx "https://www.instagram.com/p/ABC123/").
    Tom liste = intet feed, kun links. Feedet indlæses først efter samtykke til marketing. */
export const INSTAGRAM_POSTS: string[] = [];

const IgIcon = () => <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="1.5" /><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.5" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" /></svg>;
const FbIcon = () => <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M14 8h3V4h-3c-2.8 0-4 1.8-4 4.3V10H7v4h3v7h4v-7h3l.5-4H14V8.6c0-.4.3-.6.7-.6z" fill="currentColor" /></svg>;

function Feed({ en }: { en: boolean }) {
  const { consent, save } = useConsent();
  const ok = !!consent?.marketing;
  useEffect(() => {
    if (!ok) return;
    const w = window as unknown as { instgrm?: { Embeds: { process: () => void } } };
    if (w.instgrm) { w.instgrm.Embeds.process(); return; }
    const s = document.createElement("script"); s.src = "https://www.instagram.com/embed.js"; s.async = true; document.body.appendChild(s);
  }, [ok]);
  if (!ok) return (
    <div className="social__gate">
      <p>{en ? "Our Instagram posts are shown here once you accept marketing cookies (Instagram sets cookies)." : "Vores Instagram-opslag vises her, når du accepterer marketingcookies (Instagram sætter cookies)."}</p>
      <button type="button" className="btn btn--outline" onClick={() => save({ ...(consent ?? { statistics: false, external: false }), marketing: true })}>{en ? "Show Instagram posts" : "Vis Instagram-opslag"}</button>
    </div>
  );
  return (
    <ul className="social__feed">
      {INSTAGRAM_POSTS.map((u) => <li key={u}><blockquote className="instagram-media" data-instgrm-permalink={u} data-instgrm-version="14"><a href={u} target="_blank" rel="noopener">{en ? "See the post on Instagram" : "Se opslaget på Instagram"}</a></blockquote></li>)}
    </ul>
  );
}

/** Lille sektion på forsiden med links til Instagram og Facebook */
export default function Social() {
  const en = useEn();
  return (
    <section className="social" aria-labelledby="social-h">
      <div className="container">
        <div className="social__head">
          <h2 id="social-h" className="social__h">{en ? "Follow us" : "Følg os"}</h2>
          <ul className="social__links">
            <li><a href={business.instagram} target="_blank" rel="noopener"><IgIcon /> Instagram</a></li>
            <li><a href={business.facebook} target="_blank" rel="noopener"><FbIcon /> Facebook</a></li>
          </ul>
        </div>
        {INSTAGRAM_POSTS.length > 0 && <Feed en={en} />}
      </div>
    </section>
  );
}
