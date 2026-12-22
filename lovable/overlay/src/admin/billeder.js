/**
 * Billeder til produkter. Browseren laver selv de mindre udgaver, så siden forbliver hurtig, og sender dem sammen med originalen.
 *   s: 480 px (lister og kort) · m: 1.000 px (produktsiden) · z: fuld størrelse (forstørrelsesglasset, kun fra 1.600 px)
 * Originalen gemmes uændret i et lukket lager.
 */
export const MAKS_MB = 15;
const TYPER = ["image/jpeg", "image/png", "image/webp"];
export const TILLAD = TYPER.join(",");
const MAKS_PX = 16_000_000; // iPhone kan ikke tegne større billeder

export const lagerUrl = (src, base) => (src?.startsWith("lager/") ? `${base}/storage/v1/object/public/produkter/${src}` : src);

export function tjekFil(f) {
  if (!TYPER.includes(f.type)) return "Filen skal være JPG, PNG eller WebP.";
  if (f.size > MAKS_MB * 1024 * 1024) return `Filen fylder ${(f.size / 1048576).toLocaleString("da-DK", { maximumFractionDigits: 1 })} MB. Den må højst fylde ${MAKS_MB} MB.`;
  if (!f.size) return "Filen er tom.";
  return null;
}
const blob = (c, type, q) => new Promise((ok) => c.toBlob(ok, type, q));
async function udgave(bmp, bredde, hoejde) {
  const c = document.createElement("canvas");
  c.width = bredde; c.height = hoejde;
  const x = c.getContext("2d");
  x.imageSmoothingQuality = "high";
  x.drawImage(bmp, 0, 0, bredde, hoejde);
  const w = await blob(c, "image/webp", 0.86);
  if (w?.type === "image/webp") return w;
  // Safari kan ikke gemme WebP: JPG på hvid bund
  x.globalCompositeOperation = "destination-over"; x.fillStyle = "#fff"; x.fillRect(0, 0, bredde, hoejde);
  return blob(c, "image/jpeg", 0.88);
}
async function goerKlar(fil) {
  let bmp;
  try { bmp = await createImageBitmap(fil, { imageOrientation: "from-image" }); } catch { throw new Error("Billedet kan ikke læses. Filen er måske beskadiget."); }
  const k = Math.min(1, Math.sqrt(MAKS_PX / (bmp.width * bmp.height)));
  const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
  if (w < 50 || h < 50) throw new Error("Billedet er for lille.");
  const maal = (maks) => { const q = Math.min(1, maks / Math.max(w, h)); return [Math.max(1, Math.round(w * q)), Math.max(1, Math.round(h * q))]; };
  const s = await udgave(bmp, ...maal(480)), m = await udgave(bmp, ...maal(1000)), z = w >= 1600 ? await udgave(bmp, w, h) : null;
  bmp.close?.();
  if (!s || !m) throw new Error("Billedet kunne ikke gøres mindre.");
  return { s, m, z, w };
}
/** Sender ét billede. paaDel(0-1) er den del, der faktisk er sendt */
export async function sendBillede(fil, paaDel) {
  const { s, m, z, w } = await goerKlar(fil);
  const f = new FormData();
  f.append("bredde", String(w)); f.append("original", fil); f.append("s", s); f.append("m", m); if (z) f.append("z", z);
  return new Promise((ok, nej) => {
    const x = new XMLHttpRequest();
    x.open("POST", "/api/admin/billede");
    x.responseType = "json"; x.timeout = 300_000;
    x.upload.onprogress = (e) => e.lengthComputable && paaDel?.(e.loaded / e.total);
    x.onload = () => (x.status === 200 && x.response?.src ? ok(x.response.src) : nej(new Error(x.response?.fejl || "Billedet kunne ikke gemmes. Prøv igen.")));
    x.onerror = x.ontimeout = () => nej(new Error("Forbindelsen blev afbrudt. Prøv igen."));
    x.send(f);
  });
}
