import { Outlet, createFileRoute } from "@tanstack/react-router";
import adminCss from "@/styles/admin.css?url";

/** Alt under /admin: egen stil, aldrig i søgemaskiner, aldrig gemt i mellemlagre og kan ikke vises inde i andre sider */
export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin | Knud Pedersen" }, { name: "robots", content: "noindex, nofollow" }], links: [{ rel: "stylesheet", href: adminCss }] }),
  headers: () => ({ "Cache-Control": "no-store, private", "X-Robots-Tag": "noindex, nofollow", "X-Frame-Options": "DENY", "Content-Security-Policy": "frame-ancestors 'none'", "Referrer-Policy": "no-referrer" }),
  component: () => <div className="adm"><Outlet /></div>,
});
