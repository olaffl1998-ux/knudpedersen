import Header from "@/components/Header";
import Footer from "@/components/Footer";
import HeaderEn from "@/components/en/HeaderEn";
import FooterEn from "@/components/en/FooterEn";
import CampaignHero from "@/components/CampaignHero";
import { ConsentProvider } from "@/components/Consent";
import HistoryTimeline from "@/components/HistoryTimeline";
import Hours from "@/components/Hours";
import NewsList from "@/components/NewsList";
import { ServicePrices, StaffCards } from "@/components/StoreContent";
import TopBesked from "@/components/TopBesked";
import { historie, kampagner, saetIndhold } from "@/data/indhold";
import { MobileBar } from "@/components/Shell";
import Hoejtid from "@/hoejtid/Hoejtid";
import { business } from "@/lib/site";
import Forside from "@/views/page";
import ForsideEn from "@/views/en/page";

const efterDato = (a, b) => String(b.dato ?? "").localeCompare(String(a.dato ?? ""));
/** Forhåndsvisning af indhold og åbningstider med hjemmesidens egne dele. d kommer fra formularen, nu er det, siden viser i dag */
export default function VisIndhold({ d, nu, en }) {
  if (d.hoejtid) return <VisForside d={d} nu={nu} en={en} />;
  const l = { ...nu?.l };
  if (d.liste && d.type !== "besked") l[d.type] = d.type === "nyhed" ? [...d.liste].sort(efterDato) : d.type === "historie" ? [...d.liste].sort((a, b) => String(a.aar ?? "").localeCompare(String(b.aar ?? ""))) : d.liste;
  saetIndhold({ ...nu, v: `vis-${JSON.stringify(d).length}-${en}-${d.denne?.id}`, b: d.lager || nu?.b || "", startet: true, l, ...(d.tider ? { tider: d.tider } : {}), ...(d.type === "besked" ? { besked: d.denne } : {}) });
  const ramme = d.tider || d.type === "besked";
  return (
    <ConsentProvider>
      {ramme && <><TopBesked />{en ? <HeaderEn /> : <Header />}</>}
      {d.tider && <section className="section"><div className="container container--narrow"><span className="label">{en ? "Front page and contact page" : "Forsiden og kontaktsiden"}</span><h2>{en ? "Opening hours" : "Åbningstider"}</h2><Hours en={en} /></div></section>}
      {d.type === "medarbejder" && <StaffCards en={en} />}
      {d.type === "servicepris" && <ServicePrices en={en} />}
      {d.type === "nyhed" && <section className="section"><div className="container"><NewsList en={en} /></div></section>}
      {d.type === "kampagne" && <CampaignHero slides={foerst(kampagner(en), d)} />}
      {d.type === "historie" && <><HistoryTimeline en={en} /><section className="section"><div className="container"><h2>{en ? "Our history" : "Vores historie"}</h2><ol className="timeline timeline--text">{historie().filter((c) => c.id === d.denne.id).map((c) => { const t = en ? c.en : c.da; return <li key={c.id}><span className="year">{c.year}</span><div><h3>{t.title}</h3><p>{t.text}</p></div>{c.img ? <img className="timeline__photo" src={c.img} alt="" /> : <span />}</li>; })}</ol></div></section></>}
      {ramme && (en ? <FooterEn /> : <Footer />)}
    </ConsentProvider>
  );
}
/** Den kampagne, der rettes, vises først */
const foerst = (slides, d) => { const i = d.liste.findIndex((x) => x.id === d.denne.id); return [...slides.slice(i), ...slides.slice(0, i)]; };

/** Hele forsiden med et højtidstema og de effekter, der er valgt i admin */
function VisForside({ d, nu, en }) {
  saetIndhold({ ...nu, v: `vis-${JSON.stringify(d)}-${en}`, hoejtid: d.hoejtid, hoejtid_e: d.effekter });
  return (
    <ConsentProvider>
      {en ? <HeaderEn /> : <Header />}
      <main>{en ? <ForsideEn /> : <Forside />}</main>
      {en ? <FooterEn /> : <Footer />}
      <MobileBar phone={business.phone} tel={business.phoneE164} />
      <Hoejtid valg={d.hoejtid} til={d.effekter} vis={{ sti: en ? "/en" : "/" }} />
    </ConsentProvider>
  );
}
