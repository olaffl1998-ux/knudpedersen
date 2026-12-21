import { LOGO } from "@/lib/site";

/**
 * Butikkens logo: skjoldet fra butikkens egen logofil (LOGO i src/lib/site.ts) sammen med navnet.
 *   on="light": til lys baggrund (header, menu) · on="dark": til mørk baggrund
 */
export default function Logo({ on = "light", tagline, en = false }: { on?: "light" | "dark"; tagline?: boolean; en?: boolean }) {
  const src = on === "light" ? LOGO.dark : LOGO.light;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img className="logo__img" src={src} alt="" width={LOGO.width} height={LOGO.height} decoding="async" />}
      <span className="logo__txt">
        <b>KNUD PEDERSEN</b>
        {tagline && <small className={en ? "logo__tag-en" : undefined}>{en ? "Watches & jewellery · Aarhus" : "Ure & smykker · Aarhus"}</small>}
      </span>
    </>
  );
}
