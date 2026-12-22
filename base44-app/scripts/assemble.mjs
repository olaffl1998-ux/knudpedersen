import fs from "node:fs";
import path from "node:path";
const S = path.resolve(process.argv[2]), O = path.join(S, "out"), A = path.resolve(process.argv[3]);
fs.rmSync(path.join(A, "src"), { recursive: true, force: true });

const cp = (a, b) => { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.cpSync(a, b, { recursive: true }); };
cp(path.join(O, "components"), `${A}/src/components`);
cp(path.join(O, "data"), `${A}/src/data`);
cp(path.join(S, "src/data/rolex/content.json"), `${A}/src/data/rolex/content.json`);
cp(path.join(O, "lib"), `${A}/src/lib`);
cp(path.join(S, "src/app/globals.css"), `${A}/src/styles/globals.css`);
cp(path.join(S, "src/app/rolex/rolex.css"), `${A}/src/styles/rolex.css`);
cp(path.join(S, "src/app/icon.svg"), `${A}/public/icon.svg`);

// views
const clean = (p) => p.replace(/\[([^\]]+)\]/g, "$1");
const pages = [];
const walk = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith(".jsx") || e.name.endsWith(".js")) {
      const rel = path.relative(path.join(O, "app"), p);
      let src = fs.readFileSync(p, "utf8").replace(/^import "\.\.?\/[^"]*\.css";\n/gm, "");
      fs.mkdirSync(path.dirname(`${A}/src/views/${clean(rel)}`), { recursive: true });
      fs.writeFileSync(`${A}/src/views/${clean(rel)}`, src);
      if (e.name === "page.jsx") pages.push(path.dirname(rel) === "." ? "" : path.dirname(rel));
    }
  }
};
walk(path.join(O, "app"));

// routes
const hasChildPages = (dir) => pages.some((p) => p !== dir && p.startsWith(dir === "" ? "" : dir + "/"));
const layouts = ["rolex"];
const routes = [];
for (const dir of pages) {
  const segs = dir ? dir.split("/").map((s) => s.replace(/^\[(.+)\]$/, "$$$1")) : [];
  const params = dir ? dir.split("/").filter((s) => s.startsWith("[")).map((s) => s.slice(1, -1)) : [];
  let file, routePath;
  if (!dir) { file = "index.jsx"; routePath = "/"; }
  else if (hasChildPages(dir) || layouts.includes(dir)) { file = segs.join(".") + ".index.jsx"; routePath = "/" + segs.join("/") + "/"; }
  else { file = segs.join(".") + ".jsx"; routePath = "/" + segs.join("/"); }
  const view = "@/views/" + (dir ? clean(dir) + "/" : "") + "page";
  const dyn = params.length > 0;
  // Siden hentes som sin egen fil (code splitting): loaderen importerer den dynamisk og beregner metadata,
  // så katalogdata og sidekomponenter ikke havner i det fælles hovedbundt, som alle sider skal hente
  const code = `import { createFileRoute${dyn ? ", notFound" : ""} } from "@tanstack/react-router";
import Page from "${view}";
import { metaHead } from "@/lib/next/meta";
${dyn ? `import { hentFrisk } from "@/lib/frisk";
` : ""}
${dyn ? `/** Findes siden? Ukendte sider har ingen titel */
const findes = (mod, params) => !mod.generateMetadata || Object.keys(mod.generateMetadata({ params }) || {}).length > 0;

` : ""}export const Route = createFileRoute("${routePath}")({
${dyn ? `  // Kun på serveren: en helt ny vare må ikke være "ikke fundet", fordi serveren stadig husker den forrige liste
  beforeLoad: async ({ params, context }) => { if (context.gammel && !findes(await import("${view}"), params)) await hentFrisk(); },
` : ""}  loader: async (${dyn ? "{ params }" : ""}) => {
    const mod = await import("${view}");
${dyn ? `    if (!findes(mod, params)) throw notFound();
` : ""}    return { head: metaHead(mod${dyn ? ", params" : ""}) };
  },
  head: ({ loaderData }) => loaderData?.head ?? {},
  component: RouteComponent,
});

function RouteComponent() {
${dyn ? "  const params = Route.useParams();\n  return <Page params={params} />;" : "  return <Page />;"}
}
`;
  fs.mkdirSync(`${A}/src/routes`, { recursive: true });
  fs.writeFileSync(`${A}/src/routes/${file}`, code);
  routes.push(`${file} -> ${routePath}`);
}
// rolex layout
fs.writeFileSync(`${A}/src/routes/rolex.jsx`, `import { createFileRoute, Outlet } from "@tanstack/react-router";
import RolexLayout from "@/views/rolex/layout";

export const Route = createFileRoute("/rolex")({
  component: () => <RolexLayout><Outlet /></RolexLayout>,
});
`);
console.log(routes.join("\n"));
