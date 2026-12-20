import { useLocation, useParams } from "react-router-dom";

const SHOP_SUB_ROUTES = new Set([
  "",
  "login",
  "register",
  "owner",
  "dashboard",
  "admin",
  "onboarding",
  "terms",
  "privacy",
  "refund",
  "product",
  "cart",
  "checkout",
  "payment",
  "confirmed",
  "order-track",
  "support",
]);

// Free hosting domains (Vercel, Netlify, ...) put the project name in front of
// their own domain. That name is NOT a shop code, so these hosts are always the
// main site. Shops live on <code>.qshopn.com (or <code>.localhost in dev).
const HOSTING_DOMAINS = [
  "vercel.app",
  "netlify.app",
  "pages.dev",
  "onrender.com",
  "github.io",
  "web.app",
  "firebaseapp.com",
];

export function isHostingDomain(hostname = window.location.hostname) {
  const host = String(hostname).toLowerCase();
  return HOSTING_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`));
}

export function isSubdomainHost(hostname = window.location.hostname) {
  if (isHostingDomain(hostname)) return false;
  const parts = hostname.split(".");
  return (
    (parts.length > 2 && !["www", "app", "admin"].includes(parts[0].toLowerCase())) ||
    (parts.length === 2 && parts[1] === "localhost" && parts[0].toLowerCase() !== "www")
  );
}

function useShopCode() {
  const params = useParams();
  const location = useLocation();
  const routeParam = params.shopCode || params.shopName;
  const hostname = window.location.hostname;
  const pathname = window.location.pathname;

  // 1. Production / local subdomain (e.g. gnw1j8.qshopn.com or gnw1j8.localhost)
  if (isSubdomainHost(hostname)) {
    const code = hostname.split(".")[0].toUpperCase();
    sessionStorage.setItem("activeShopCode", code);
    return code;
  }

  // 2. Route param from React Router (:shopCode or :shopName)
  if (routeParam && !SHOP_SUB_ROUTES.has(routeParam.toLowerCase())) {
    const code = routeParam.toUpperCase();
    sessionStorage.setItem("activeShopCode", code);
    return code;
  }

  // 3. First path segment on localhost (e.g. localhost:5173/GNW1J8 or localhost:5173/GNW1J8/product/16)
  const firstPath = pathname.split("/")[1];
  if (firstPath && !SHOP_SUB_ROUTES.has(firstPath.toLowerCase())) {
    const code = firstPath.toUpperCase();
    sessionStorage.setItem("activeShopCode", code);
    return code;
  }

  // 4. Fallback for local sub-routes like localhost:5173/product/16 without subdomain
  const stateCode = location.state?.shopCode;
  if (stateCode) {
    const code = String(stateCode).toUpperCase();
    sessionStorage.setItem("activeShopCode", code);
    return code;
  }

  return (
    sessionStorage.getItem("activeShopCode") ||
    localStorage.getItem("shopCode") ||
    null
  );
}

export default useShopCode;
