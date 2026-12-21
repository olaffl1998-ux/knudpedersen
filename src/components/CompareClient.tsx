"use client";

import Link from "next/link";
import { formatPrice, thumb } from "@/lib/site";
import { useCompare } from "./Compare";
import { useEn } from "@/lib/useEn";
import { L, tr } from "@/lib/i18n";

export type CmpItem = { key: string; brand: string; name: string; ref: string; price: number; image: string | null; href: string; rows: Record<string, string> };

export function CompareClient({ items }: { items: CmpItem[] }) {
  const { ids, toggle } = useCompare();
  const en = useEn();
  const T = (da: string, e: string) => (en ? e : da);
  const list = ids.map((id) => items.find((i) => i.key === id)).filter(Boolean) as CmpItem[];
  if (!list.length) return <div className="empty"><p>{T("Du har ikke valgt nogen ure endnu. Tryk på \"Sammenlign\" ved et ur for at sætte det her.", "You have not chosen any watches yet. Tap \"Compare\" on a watch to add it here.")}</p><p className="btn-row"><Link className="btn" href={en ? "/en/watches" : "/ure"}>{T("Se alle ure", "See all watches")}</Link></p></div>;
  const rows = Object.keys(list[0].rows).filter((r) => list.some((i) => i.rows[r]));
  const differs = (r: string) => new Set(list.map((i) => i.rows[r])).size > 1;
  const subject = list.map((i) => `${i.brand} ${i.name} (${i.ref})`).join(", ");
  return (
    <>
      <div className="cmp-wrap">
        <table className="cmp" style={{ ["--n" as string]: list.length }}>
          <thead>
            <tr>
              <th scope="col"><span className="sr-only">{T("Egenskab", "Feature")}</span></th>
              {list.map((i) => (
                <th scope="col" key={i.key}>
                  <div className="cmp__media">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {i.image && <img src={thumb(i.image)} alt={`${i.brand} ${i.name}`} loading="eager" decoding="async" />}
                    <button type="button" className="cmp__x" onClick={() => toggle(i.key)} aria-label={T(`Fjern ${i.brand} ${i.name}`, `Remove ${i.brand} ${i.name}`)}>×</button>
                  </div>
                  <span className="card__brand">{i.brand}</span>
                  <Link className="cmp__name" href={L(i.href, en)}>{i.name}</Link>
                  <span className="card__meta">{i.ref}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="cmp__price"><th scope="row">{T("Vejl. pris", "Rec. price")}</th>{list.map((i) => <td key={i.key}>{formatPrice(i.price)}</td>)}</tr>
            {rows.map((r) => (
              <tr key={r} className={differs(r) ? "is-diff" : ""}><th scope="row">{tr(r, en)}</th>{list.map((i) => <td key={i.key}>{tr(i.rows[r], en) || "–"}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.length < 3 && <p className="muted" style={{ marginTop: 24 }}>{en ? `You can add ${3 - list.length === 1 ? "one more watch" : "two more watches"}. ` : `Du kan tilføje ${3 - list.length === 1 ? "ét ur" : "to ure"} mere. `}<Link href={en ? "/en/watches" : "/ure"}>{T("Find flere ure", "Find more watches")}</Link></p>}
      <p className="btn-row" style={{ marginTop: 40 }}><Link className="btn" href={`${en ? "/en/book" : "/book-tid"}?emne=${encodeURIComponent(subject.slice(0, 300))}`}>{T("Book tid og prøv dem i butikken", "Book an appointment to try them on")}</Link></p>
    </>
  );
}
