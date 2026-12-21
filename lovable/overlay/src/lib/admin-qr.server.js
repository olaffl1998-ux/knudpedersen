import { encode } from "uqr";
import { LOGO_BOX, LOGO_EDGE, LOGO_LETTERS } from "@/data/logoPaths";

/** QR-kode med butikkens skjold i midten. Højeste fejlretning (H, 30 %), så koden kan læses, selv om skjoldet dækker lidt af den */
export function qrMedSkjold(tekst) {
  const { data, size } = encode(tekst, { ecc: "H", border: 3 });
  let d = "";
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (data[y][x]) { let w = 1; while (x + w < size && data[y][x + w]) w++; d += `M${x} ${y}h${w}v1h-${w}z`; x += w; }
  const h = size * 0.2, w = (h * 139) / 184, x0 = (size - w) / 2, y0 = (size - h) / 2, p = 0.9;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#231f20"/><rect x="${x0 - p}" y="${y0 - p}" width="${w + 2 * p}" height="${h + 2 * p}" fill="#fff"/><svg x="${x0}" y="${y0}" width="${w}" height="${h}" viewBox="${LOGO_BOX}" shape-rendering="geometricPrecision"><path d="${LOGO_EDGE}" fill="none" stroke="#231f20" stroke-width="7"/><path d="${LOGO_LETTERS.join("")}" fill="#231f20" fill-rule="evenodd"/></svg></svg>`;
}
