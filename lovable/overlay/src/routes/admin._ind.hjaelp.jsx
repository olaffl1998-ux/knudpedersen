import { Link, createFileRoute, useLoaderData } from "@tanstack/react-router";
import { kan } from "@/admin/session";
import { side } from "@/admin/ui";

export const Route = createFileRoute("/admin/_ind/hjaelp")({ ...side, component: Hjaelp });

/** Korte vejledninger. Alle kan læse dem, men linkene følger rollen */
function Hjaelp() {
  const { mig } = Route.useRouteContext();
  const test = useLoaderData({ from: "__root__", select: (d) => d?.til !== false });
  const til = (maa, to, tekst, search) => (maa ? <p><Link to={to} search={search} className="a-knap a-knap--let">{tekst}</Link></p> : <p className="a-graa">Din rolle har ikke adgang til at gøre det her. Spørg din chef, hvis du mangler adgangen.</p>);
  const V = ({ id, titel, children }) => <section className="a-kort a-hjaelp" aria-labelledby={`${id}-t`} id={id}><h2 id={`${id}-t`}>{titel}</h2>{children}</section>;
  const emner = [...(test || !mig.mailOpsat ? [["test", "Testtilstand og e-mail"]] : []), ["login", "Sådan logger du ind"], ["produkt", "Sådan retter du en pris og tilføjer et produkt"], ["kunde", "Sådan behandler du en booking og en henvendelse"], ["luk", "Sådan lukker du en dag"], ["gendan", "Sådan fortryder du en ændring"], ...(mig.fuld ? [["backup", "Sådan gendanner du en backup"]] : [])];
  return (
    <>
      <h1>Hjælp</h1>
      <nav aria-label="Vejledninger"><ul className="a-punkter">{emner.map(([id, t]) => <li key={id}><a href={`#${id}`}>{t}</a></li>)}</ul></nav>
      {(test || !mig.mailOpsat) && <V id="test" titel="Testtilstand og e-mail">
        {test && <p><b>Testtilstand er slået til.</b> Bookinger og beskeder fra hjemmesiden går ikke til butikken, og mails sendes kun til godkendte testadresser.</p>}
        {!mig.mailOpsat && <p><b>E-mail er ikke sat op.</b> Hverken kunder eller butik får mails endnu. Giv selv kunden besked, når du bekræfter, flytter eller aflyser en booking, og hold øje med nye henvendelser i menuen.</p>}
      </V>}
      <V id="login" titel="Sådan logger du ind">
        <ol>
          <li>Åbn hjemmesiden, og skriv /admin efter adressen.</li>
          <li>Skriv din e-mail og din adgangskode, og tryk Log ind.</li>
          <li>CEO og Digital Arkitekt skriver også de seks cifre fra appen på telefonen.</li>
          <li>Har du glemt koden, så tryk "Glemt adgangskode", og følg linket i mailen.</li>
          <li>Du bliver logget ud efter 30 minutter uden aktivitet. Log altid ud på en fælles computer.</li>
        </ol>
        <p>Hver person har sin egen bruger. Del aldrig din adgangskode.</p>
      </V>
      <V id="produkt" titel="Sådan retter du en pris og tilføjer et produkt">
        <h3>Ret en pris</h3>
        <ol><li>Tryk Produkter i menuen.</li><li>Søg på modellen eller referencen, og åbn produktet.</li><li>Skriv den nye pris som et helt tal, fx 24500. Er feltet tomt, viser siden "Pris på forespørgsel".</li><li>Tryk Gem. Den nye pris står på hjemmesiden med det samme.</li></ol>
        <h3>Tilføj et produkt</h3>
        <ol><li>Tryk Produkter og derefter Tilføj produkt.</li><li>Vælg kategori og mærke, og skriv modellens navn og reference.</li><li>Tilføj billeder, og udfyld resten af felterne.</li><li>Tryk Forhåndsvis, og se produktet igennem.</li><li>Gem som kladde, eller offentliggør, når det er klar.</li></ol>
        <p>Rolex kan ikke ændres her, fordi Rolex skal godkende ændringer.</p>
        {til(kan(mig, "priser", "rediger"), "/admin/produkter", "Gå til produkter")}
      </V>
      <V id="kunde" titel="Sådan behandler du en booking og en henvendelse">
        <h3>En booking</h3>
        <ol><li>Tryk Bookinger i menuen. Tallet viser, hvor mange der er nye.</li><li>Åbn bookingen, og se, hvad kunden ønsker.</li><li>Tryk Bekræft. Passer tiden ikke, så tryk Flyt, og vælg en ny.</li><li>Vælg eventuelt en ansvarlig, og skriv en intern note. Kunden kan ikke se noten.</li><li>Efter besøget sætter du den til Gennemført eller Udeblevet.</li></ol>
        <h3>En henvendelse</h3>
        <ol><li>Tryk Henvendelser i menuen, og åbn beskeden.</li><li>Svar kunden med knapperne Ring eller Skriv en mail.</li><li>Sæt status til Besvaret, eller til Venter på kunden, hvis du mangler svar.</li><li>Vil kunden komme forbi, så tryk Lav om til booking.</li></ol>
        {til(mig.maaSeBookinger, "/admin/bookinger", "Gå til bookinger")}
      </V>
      <V id="luk" titel="Sådan lukker du en dag">
        <ol><li>Tryk Åbningstider i menuen.</li><li>Tryk Tilføj dag eller periode.</li><li>Vælg datoen, og vælg Lukket. Skriv, hvorfor I holder lukket, på dansk og engelsk.</li><li>Tryk Forhåndsvis for at se, hvordan det kommer til at se ud.</li><li>Tryk Gem. Kunderne kan ikke længere booke den dag.</li></ol>
        <p>Er der bookinger den dag, får du dem vist først. De bliver ikke aflyst af sig selv, så ring til kunderne.</p>
        {til(kan(mig, "saerlige_tider", "rediger"), "/admin/aabningstider", "Gå til åbningstider")}
      </V>
      <V id="gendan" titel="Sådan fortryder du en ændring">
        <ol><li>Tryk Historik i menuen.</li><li>Find ændringen. Du kan vælge område, bruger og dato.</li><li>Tryk Gendan udgaven fra før.</li><li>Se, hvad der bliver ændret, og tryk Gendan.</li></ol>
        {til(mig.fuld || mig.rolle === "butikschef", "/admin/historik", "Gå til historik")}
      </V>
      {mig.fuld && <V id="backup" titel="Sådan gendanner du en backup">
        <p>Lovable tager selv en backup af databasen hver dag og gemmer den i cirka 14 dage. Skal du kun fortryde én ændring, så brug Historik i stedet.</p>
        <ol><li>Åbn projektet i Lovable.</li><li>Tryk More, Database og Manage, og vælg Backups.</li><li>Find dagen lige før fejlen. Tidspunkterne er i UTC, som er en time bagud om vinteren og to om sommeren.</li><li>Tryk "Restore to this backup", og bekræft.</li><li>Siden kan være væk i nogle minutter. Prøv bagefter at logge ind og åbne en booking.</li></ol>
        <p><b>Vær opmærksom på:</b></p>
        <ul className="a-punkter"><li>Alt, der er kommet ind efter backuppen, går tabt. Det gælder også bookinger. Det kan ikke fortrydes.</li><li>Hent derfor først en kopi af nye bookinger og henvendelser med Eksportér til Excel.</li><li>Billeder, der er lagt op i admin, er ikke med i backuppen og bliver ikke ændret.</li><li>Kunder, der er slettet siden backuppen, kommer tilbage og skal slettes igen under Persondata.</li></ul>
        <p>Du kan også hente hele databasen som en fil: More, Database, Manage, Settings og "Export data". Det kan gøres én gang i døgnet.</p>
      </V>}
    </>
  );
}
