"use client";
import Link from "@/lib/next/link";
import { usePathname } from "@/lib/next/navigation";
import StoppedWatch from "@/components/StoppedWatch";
/** 404-siden på dansk og engelsk. På adresser under /rolex vises den uden tegning */
export default function NotFound() {
    const path = usePathname() || "/";
    const en = path === "/en" || path.startsWith("/en/");
    return (<section className="section not-found">
      <div className="container container--narrow center">
        {!path.startsWith("/rolex") && <StoppedWatch />}
        <span className="label">{en ? "Error 404" : "Fejl 404"}</span>
        <h1>{en ? "Time has stopped here." : "Her er tiden gået i stå."}</h1>
        <p className="lead">{en ? "This page no longer exists, but we are happy to help you on your way." : "Siden findes ikke længere, men vi hjælper dig gerne videre."}</p>
        <form className="search-box" role="search" action={en ? "/en/search" : "/soeg"}>
          <label htmlFor="nf-q" className="sr-only">{en ? "Search" : "Søg"}</label>
          <input id="nf-q" name="q" type="search" placeholder={en ? "Search by brand, model or reference" : "Søg efter mærke, model eller reference"}/>
        </form>
        <p className="btn-row" style={{ justifyContent: "center" }}>
          <Link className="btn" href={en ? "/en/watches" : "/ure"}>{en ? "See watches" : "Se ure"}</Link>
          <Link className="btn btn--outline" href={en ? "/en/book" : "/book-tid"}>{en ? "Book an appointment" : "Book tid"}</Link>
          <Link className="btn btn--outline" href={en ? "/en" : "/"}>{en ? "To the front page" : "Til forsiden"}</Link>
        </p>
      </div>
    </section>);
}
