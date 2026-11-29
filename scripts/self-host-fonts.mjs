// Henter Google-skrifterne én gang og lægger dem i public/fonts, så besøgendes IP-adresse ikke sendes til Google (GDPR).
// Kør: node scripts/self-host-fonts.mjs   (kun latin og latin-ext, woff2)
import fs from "node:fs";
import crypto from "node:crypto";
export const fontSlug = (q) => q.replace(/^family=/, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase().slice(0, 90);
const queries = new Set([
  "family=Cormorant+Garamond:wght@300;400;500&family=Inter:wght@300;400;500",
  "family=Archivo:wdth,wght@75..100,600..900",
]);
const bs = fs.readFileSync("src/data/brandStyles.ts", "utf8");
for (const m of bs.matchAll(/gf\("([^"]+)"\)/g)) queries.add(m[1]);
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
fs.mkdirSync("public/fonts", { recursive: true });
let files = 0, bytes = 0;
for (const q of queries) {
  const css = await (await fetch(`https://fonts.googleapis.com/css2?${q}&display=swap`, { headers: { "User-Agent": UA } })).text();
  const blocks = css.split(/(?=\/\* [a-z-]+ \*\/)/).filter((b) => /^\/\* (latin|latin-ext) \*\//.test(b));
  let out = "";
  for (let b of blocks) {
    for (const [, url] of b.matchAll(/url\((https:[^)]+)\)/g)) {
      const name = crypto.createHash("sha1").update(url).digest("hex").slice(0, 16) + ".woff2";
      const dest = `public/fonts/${name}`;
      if (!fs.existsSync(dest)) { const buf = Buffer.from(await (await fetch(url)).arrayBuffer()); fs.writeFileSync(dest, buf); files++; bytes += buf.length; }
      b = b.replace(url, `/fonts/${name}`);
    }
    out += b;
  }
  fs.writeFileSync(`public/fonts/${fontSlug(q)}.css`, out);
  console.log(fontSlug(q), blocks.length, "blokke");
}
console.log(`${files} nye skriftfiler, ${(bytes / 1024).toFixed(0)} KB`);
