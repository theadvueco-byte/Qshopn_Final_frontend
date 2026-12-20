import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import ShopRoutes from "./ShopRoutes";
import MainRoutes from "./MainRoutes";
import { isHostingDomain } from "./lib/useShopCode";

const App = () => {
  const subdomainMode = isSubdomain();

  return (
    <Router>
      {subdomainMode ? <ShopRoutes /> : <MainRoutes />}
    </Router>
  );
};

export default App;

function isSubdomain() {
  const hostname = window.location.hostname;
  const pathname = window.location.pathname;

  // Localhost subdomain (e.g. gnw1j8.localhost)
  const parts = hostname.split(".");
  if (parts.length === 2 && parts[1] === "localhost" && parts[0].toLowerCase() !== "www") {
    return true;
  }

  // LOCAL DEVELOPMENT FIX (localhost or IP address like 192.168.x.x)
  const isIp = /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname);
  if (hostname === "localhost" || isIp) {
    const firstPath = pathname.split("/")[1];

    const systemRoutes = [
      "",
      "login",
      "register",
      "owner",
      "dashboard",
      "admin",
      "onboarding",
      "terms",
      "privacy",
      "refund"
    ];

    return firstPath && !systemRoutes.includes(firstPath);
  }

  // Free hosting links (e.g. my-app.vercel.app) are the main site, not a shop.
  if (isHostingDomain(hostname)) return false;

  if (parts.length < 3) return false;

  const sub = parts[0].toLowerCase();

  if (sub === "www" || sub === "app" || sub === "admin") {
    return false;
  }

  return true;
}
