import { LogoMark } from "./LogoLoader";

/** Guldstregen tegner skjoldet og derefter et flueben ved siden af (1,6 sek. i alt). Stillestående ved reduceret bevægelse */
export default function ConfirmMark() {
  return (
    <span className="kpl cfm" aria-hidden="true">
      <LogoMark />
      <svg className="cfm__v" viewBox="0 0 40 32" fill="none"><path pathLength={1} d="M3 17 L15 28 L37 4" /></svg>
    </span>
  );
}
