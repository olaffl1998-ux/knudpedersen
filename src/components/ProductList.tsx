"use client";

import Link from "next/link";
import { thumb } from "@/lib/site";
import { useEffect, useMemo, useState } from "react";
import type { IndexItem } from "@/lib/productIndex";
import { formatPrice } from "@/lib/site";
import { HeartButton, useWishlist } from "./Wishlist";
import { useEn } from "@/lib/useEn";
import { L, trName } from "@/lib/i18n";

function Card({ it }: { it: IndexItem }) {
  const en = useEn();
  const name = (en && it.nameEn) || trName(it.name, en);
  const label = `${it.brand} ${name}`;
  return (
    <article className="card">
      <div className="card__media">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {it.image ? <img src={thumb(it.image)} alt={it.ref ? `${label}, reference ${it.ref}` : label} loading="lazy" decoding="async" /> : <div className="ph" aria-hidden="true">{en ? "[Product image]" : "[Produktbillede]"}</div>}
        <HeartButton id={it.id} label={label} />
      </div>
      <div className="card__body">
        <span className="card__brand">{it.brand}</span>
        <Link className="card__name" href={L(it.href, en)}>{name}</Link>
        {it.ref && <span className="card__meta">{it.ref}</span>}
        <span className="card__price">{it.price ? <><small>{en ? "Rec. price" : "Vejl. pris"}</small>{formatPrice(it.price)}</> : en ? "Price on request" : "Pris på forespørgsel"}</span>
      </div>
    </article>
  );
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Søgning i ure og smykker (Rolex søges ikke her, Rolex har sin egen sektion) */
export function SearchClient({ items }: { items: IndexItem[] }) {
  const [q, setQ] = useState("");
  const [n, setN] = useState(24);
  const en = useEn();
  const T = (da: string, e: string) => (en ? e : da);
  useEffect(() => { setQ(new URLSearchParams(window.location.search).get("q") || ""); }, []);
  const hits = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return items.filter((it) => { const hay = norm(`${it.brand} ${it.name} ${it.nameEn ?? trName(it.name, true)} ${it.ref} ${it.kind}`); return words.every((w) => hay.includes(w)); });
  }, [q, items]);
  const update = (v: string) => {
    setQ(v); setN(24);
    const u = new URL(window.location.href);
    if (v) u.searchParams.set("q", v); else u.searchParams.delete("q");
    window.history.replaceState(window.history.state, "", u);
    window.dispatchEvent(new Event("kp-url"));
  };
  return (
    <>
      <form className="search-box" role="search" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="q" className="sr-only">{T("Søg efter ure og smykker", "Search watches and jewellery")}</label>
        <input id="q" type="search" value={q} onChange={(e) => update(e.target.value)} placeholder={T("Søg efter mærke, model eller reference", "Search by brand, model or reference")} autoFocus autoComplete="off" />
      </form>
      <p className="muted" style={{ marginTop: 16 }} role="status" aria-live="polite">{q ? (en ? `${hits.length} result${hits.length === 1 ? "" : "s"} for "${q}"` : `${hits.length} resultat${hits.length === 1 ? "" : "er"} for "${q}"`) : T("Skriv for at søge blandt ure og smykker.", "Type to search watches and jewellery.")}</p>
      {hits.length > 0 && <div className="cards">{hits.slice(0, n).map((it) => <Card key={it.id} it={it} />)}</div>}
      {hits.length > n && <p className="center"><button className="btn btn--outline" type="button" onClick={() => setN(n + 24)}>{T("Vis flere", "Show more")}</button></p>}
      {q && !hits.length && <div className="empty"><p>{T("Ingen resultater. Prøv et andet ord, eller ", "No results. Try another word, or ")}<Link href={en ? "/en/visit" : "/kontakt"}>{T("kontakt os", "contact us")}</Link>{T(", så hjælper vi dig.", " and we will help you.")}</p></div>}
    </>
  );
}

const SHARE_KEY = "liste";
const shareUrl = (ids: string[], en?: boolean) => `${window.location.origin}${en ? "/en/wishlist" : "/oenskeliste"}?${SHARE_KEY}=${encodeURIComponent(ids.join("|"))}`;

function ShareBar({ ids, names }: { ids: string[]; names: string }) {
  const [msg, setMsg] = useState("");
  const en = useEn();
  const T = (da: string, e: string) => (en ? e : da);
  const share = async () => {
    const url = shareUrl(ids, en);
    const text = T("Min ønskeliste hos Knud Pedersen", "My wishlist at Knud Pedersen");
    try {
      if (navigator.share) { await navigator.share({ title: text, text, url }); return; }
      await navigator.clipboard.writeText(url); setMsg(T("Linket er kopieret. Sæt det ind i en besked.", "The link has been copied. Paste it into a message."));
    } catch { /* brugeren lukkede delingen */ }
  };
  const mail = () => {
    const url = shareUrl(ids, en);
    window.location.href = en
      ? `mailto:?subject=${encodeURIComponent("My wishlist at Knud Pedersen")}&body=${encodeURIComponent(`Hello\n\nHere is my wishlist from Knud Pedersen on Skt. Clemens Torv in Aarhus:\n${names}\n\nSee it here: ${url}\n`)}`
      : `mailto:?subject=${encodeURIComponent("Min ønskeliste hos Knud Pedersen")}&body=${encodeURIComponent(`Hej\n\nHer er min ønskeliste fra Knud Pedersen på Skt. Clemens Torv i Aarhus:\n${names}\n\nSe den her: ${url}\n`)}`;
  };
  return (
    <div className="wish-share">
      <div><strong>{T("Del din ønskeliste", "Share your wishlist")}</strong><span>{T("Send listen til kæresten, familien eller vennerne. De kan se den uden at oprette noget.", "Send the list to your partner, family or friends. They can see it without signing up.")}</span></div>
      <div className="wish-share__btns">
        <button type="button" className="btn" onClick={share}>{T("Del link", "Share link")}</button>
        <button type="button" className="btn btn--outline" onClick={mail}>{T("Send på mail", "Send by email")}</button>
      </div>
      {msg && <p className="muted" role="status">{msg}</p>}
    </div>
  );
}

/** Ønskelisten: viser de gemte produkter fra browseren, eller en liste nogen har delt */
export function WishlistClient({ items }: { items: IndexItem[] }) {
  const { ids, toggle } = useWishlist();
  const [shared, setShared] = useState<string[] | null>(null);
  const en = useEn();
  const T = (da: string, e: string) => (en ? e : da);
  const book = en ? "/en/book" : "/book-tid";
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get(SHARE_KEY);
    if (v) setShared(v.split("|").filter(Boolean));
  }, []);
  const find = (list: string[]) => list.map((id) => items.find((x) => x.id === id)).filter(Boolean) as IndexItem[];

  if (shared) {
    const got = find(shared);
    const missing = got.filter((g) => !ids.includes(g.id));
    return (
      <>
        <div className="wish-shared"><span className="label">{T("Delt med dig", "Shared with you")}</span><p>{en ? `Someone has sent you their wishlist with ${got.length} ${got.length === 1 ? "favourite" : "favourites"}. Drop by the store and we will gladly show them to you.` : `Nogen har sendt dig sin ønskeliste med ${got.length} ${got.length === 1 ? "favorit" : "favoritter"}. Kom forbi butikken, så viser vi dem gerne frem.`}</p></div>
        {got.length ? <div className="cards">{got.map((it) => <Card key={it.id} it={it} />)}</div> : <div className="empty"><p>{T("Listen er tom, eller varerne findes ikke længere.", "The list is empty, or the items no longer exist.")}</p></div>}
        <p className="btn-row" style={{ marginTop: 48 }}>
          {missing.length > 0 && <button type="button" className="btn btn--outline" onClick={() => missing.forEach((m) => toggle(m.id))}>{T("Gem dem på min egen ønskeliste", "Save them to my own wishlist")}</button>}
          <Link className="btn" href={book}>{T("Book tid i butikken", "Book an appointment")}</Link>
          <button type="button" className="btn btn--outline" onClick={() => { window.history.replaceState(window.history.state, "", en ? "/en/wishlist" : "/oenskeliste"); setShared(null); }}>{T("Se min egen liste", "See my own list")}</button>
        </p>
      </>
    );
  }

  const saved = find(ids);
  if (!saved.length) return <div className="empty"><p>{T("Din ønskeliste er tom. Tryk på hjertet ved et ur eller smykke for at gemme det her.", "Your wishlist is empty. Tap the heart on a watch or piece of jewellery to save it here.")}</p><p className="btn-row"><Link className="btn" href={en ? "/en/watches" : "/ure"}>{T("Se ure", "See watches")}</Link><Link className="btn btn--outline" href={en ? "/en/jewellery" : "/smykker"}>{T("Se smykker", "See jewellery")}</Link></p></div>;
  const subject = saved.map((s) => `${s.brand} ${s.name}${s.ref ? ` (${s.ref})` : ""}`).join(", ");
  return (
    <>
      <ShareBar ids={saved.map((s) => s.id)} names={saved.map((s) => `- ${s.brand} ${s.name}`).join("\n")} />
      <p className="muted">{en ? `${saved.length} saved. The list is stored in this browser.` : `${saved.length} gemt${saved.length === 1 ? "" : "e"}. Listen gemmes i denne browser.`}</p>
      <div className="cards">{saved.map((it) => <Card key={it.id} it={it} />)}</div>
      <p className="btn-row" style={{ marginTop: 48 }}><Link className="btn" href={`${book}?emne=${encodeURIComponent(subject.slice(0, 300))}`}>{T("Book tid og se dem i butikken", "Book an appointment to see them")}</Link></p>
    </>
  );
}
