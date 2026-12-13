/**
 * Downloads the other page files of the area you are in while the browser is idle,
 * so the next click does not have to wait for them.
 */
const AREAS = {
  owner: [
    () => import("../pages/dashboard/OwnerDashboard"),
    () => import("../pages/inventary/InventoryPage"),
    () => import("../pages/inventary/ProductFormPage"),
    () => import("../pages/ownerOrder/OwnerOrdersPage"),
    () => import("../pages/dashboard/OwnerEarningsPage"),
    () => import("../pages/dashboard/OwnerSubscriptionPage"),
    () => import("../pages/dashboard/OwnerSettingsPage"),
    () => import("../pages/dashboard/OwnerSupportPage"),
  ],
  admin: [
    () => import("../pages/admin/AdminHome"),
    () => import("../pages/admin/ShopsPage"),
    () => import("../pages/admin/ShopDetails"),
    () => import("../pages/admin/Verifications"),
    () => import("../pages/admin/Orders"),
    () => import("../pages/admin/Subscriptions"),
    () => import("../pages/admin/Reports"),
    () => import("../pages/admin/SubscriptionHistory"),
    () => import("../pages/admin/Analytics"),
    () => import("../pages/admin/SupportTickets"),
  ],
  visitor: [
    () => import("../pages/register/Register"),
    () => import("../components/Terms"),
    () => import("../components/Privacy"),
    () => import("../components/Refund"),
  ],
};

export function areaOf(pathname) {
  if (/^\/(owner|dashboard)(\/|$)/.test(pathname)) return "owner";
  if (/^\/admin(\/|$)/.test(pathname) && pathname !== "/admin/login") return "admin";
  if (pathname === "/" || pathname === "/login") return "visitor";
  return null;
}

const done = new Set();

export function prefetchPages(pathname) {
  const area = areaOf(pathname);
  if (!area || done.has(area) || import.meta.env.MODE === "test") return;
  done.add(area);
  const idle = window.requestIdleCallback || ((run) => setTimeout(run, 1200));
  // one after the other, so the page you are looking at is never slowed down
  idle(async () => {
    for (const load of AREAS[area]) {
      try {
        await load();
      } catch {
        /* not important: the page is downloaded again when it is opened */
      }
    }
  });
}
