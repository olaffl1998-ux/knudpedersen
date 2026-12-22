import { useRouterState } from "@tanstack/react-router";

/** Sider med booking eller beskeder. Beskeden ligger uden for sidens indhold, så Rolex-siderne ikke ændres */
const FORMULARER = /^\/(book-tid|kontakt|brugte-ure|besoeg|rolex|en\/(book|visit|pre-owned|visit-card))(\/|$)/;

/** Fast besked nederst, så længe testtilstand er slået til (styres i admin under Testtilstand) */
export default function TestBesked() {
  const sti = useRouterState({ select: (s) => s.location.pathname });
  if (!FORMULARER.test(sti)) return null;
  const en = sti.startsWith("/en");
  return <p className="testnote" role="note">{en ? "Test site – bookings and messages are not sent to the store." : "Testside – bookinger og beskeder sendes ikke til butikken."}</p>;
}
