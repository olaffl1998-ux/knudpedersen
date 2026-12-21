/** Tegning til 404-siden: et enkelt ur uden mærke eller kendt design. Sekundviseren går et øjeblik og stopper (kun CSS) */
export default function StoppedWatch() {
  const marks = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg className="nf-watch" viewBox="0 0 200 260" fill="none" aria-hidden="true">
      <path d="M70 58 76 4h48l6 54M70 202l6 54h48l6-54" />
      <rect x="181" y="123" width="9" height="14" rx="2" />
      <circle cx="100" cy="130" r="80" />
      <circle cx="100" cy="130" r="71" className="nf-watch__thin" />
      {marks.map((a) => <path key={a} d={a % 90 ? "M100 66v7" : "M100 66v13"} transform={`rotate(${a} 100 130)`} />)}
      <path className="nf-watch__hand" d="M100 130 72 100" />
      <path className="nf-watch__hand" d="M100 130l26-46" />
      <g className="nf-watch__sec"><path d="M100 146V72" /></g>
      <circle cx="100" cy="130" r="3.2" className="nf-watch__dot" />
    </svg>
  );
}
