import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, renderHook } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import api from "@/lib/axios";
import ProtectedRoute from "@/lib/ProtectedRoute";
import useShopCode, { isSubdomainHost } from "@/lib/useShopCode";
import { queryKeys } from "@/lib/queryKeys";
import { createAppQueryClient, queryClient } from "@/lib/queryClient";
import App from "@/App";

vi.mock("@/lib/axios", () => ({ default: { get: vi.fn(), post: vi.fn() } }));
vi.mock("./MainRoutes", () => ({ default: () => <div>MAIN ROUTES</div> }));
vi.mock("./ShopRoutes", () => ({ default: () => <div>SHOP ROUTES</div> }));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  window.history.pushState({}, "", "/");
});

/* ================================================================== */
/* MODULE 8 - Route guard and session                                  */
/* ================================================================== */
describe("ProtectedRoute", () => {
  const renderGuard = (allowedRoles, start = "/secret") =>
    render(
      <MemoryRouter initialEntries={[start]}>
        <Routes>
          <Route path="/login" element={<div>OWNER LOGIN</div>} />
          <Route path="/admin/login" element={<div>ADMIN LOGIN</div>} />
          <Route path="/admin" element={<div>ADMIN HOME</div>} />
          <Route element={<ProtectedRoute allowedRoles={allowedRoles} />}>
            <Route path="/secret" element={<div>SECRET PAGE</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

  it("shows 'Loading...' while it checks the session with /auth/me", () => {
    api.get.mockReturnValue(new Promise(() => {}));
    renderGuard(["CLIENT"]);
    expect(screen.getByText("Loading...")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/auth/me");
  });

  it("lets a signed-in owner with the right role in", async () => {
    api.get.mockResolvedValue({ data: {} });
    localStorage.setItem("role", "CLIENT");
    renderGuard(["CLIENT"]);
    expect(await screen.findByText("SECRET PAGE")).toBeInTheDocument();
  });

  it("sends a visitor without a session to /login", async () => {
    api.get.mockRejectedValue(new Error("401"));
    renderGuard(["CLIENT"]);
    expect(await screen.findByText("OWNER LOGIN")).toBeInTheDocument();
  });

  it("sends an admin page visitor without a session to /admin/login", async () => {
    api.get.mockRejectedValue(new Error("401"));
    renderGuard(["ADMIN"]);
    expect(await screen.findByText("ADMIN LOGIN")).toBeInTheDocument();
  });

  it("sends a signed-in user with the wrong role to the login page of that area", async () => {
    api.get.mockResolvedValue({ data: {} });
    localStorage.setItem("role", "CLIENT");
    renderGuard(["ADMIN"]);
    expect(await screen.findByText("ADMIN LOGIN")).toBeInTheDocument();
  });

  it("sends a user with no saved role to login even if the session is valid", async () => {
    api.get.mockResolvedValue({ data: {} });
    renderGuard(["CLIENT"]);
    expect(await screen.findByText("OWNER LOGIN")).toBeInTheDocument();
  });

  it("lets any signed-in user in when no roles are listed", async () => {
    api.get.mockResolvedValue({ data: {} });
    renderGuard(undefined);
    expect(await screen.findByText("SECRET PAGE")).toBeInTheDocument();
  });

  it("checks the session once per visit to the page", async () => {
    api.get.mockResolvedValue({ data: {} });
    localStorage.setItem("role", "CLIENT");
    renderGuard(["CLIENT"]);
    await screen.findByText("SECRET PAGE");
    expect(api.get).toHaveBeenCalledTimes(1);
  });

  // OBSERVATION: the role is read from the browser's local storage, so the page-level guard can be passed by editing it.
  // The server still checks the real role on every request; the guard only decides which page is shown.
  it("trusts the role saved in local storage for the page guard", async () => {
    api.get.mockResolvedValue({ data: {} });
    localStorage.setItem("role", "ADMIN");
    renderGuard(["ADMIN"]);
    expect(await screen.findByText("SECRET PAGE")).toBeInTheDocument();
  });

  // FIXED (was a known issue): an admin who opens an owner page is sent to the owner /login page, which looks like being signed out.
  // They are not told they are on the wrong area and are not sent to /admin.
  it("sends a signed-in admin who opens an owner page to the admin area", async () => {
    api.get.mockResolvedValue({ data: {} });
    localStorage.setItem("role", "ADMIN");
    renderGuard(["CLIENT"]);
    expect(await screen.findByText("ADMIN HOME")).toBeInTheDocument();
  });
});

describe("App - shop site or main site", () => {
  const at = (path) => {
    window.history.pushState({}, "", path);
    render(<App />);
  };

  it.each(["/", "/login", "/register", "/owner/home", "/dashboard/orders", "/admin", "/onboarding/info", "/terms", "/privacy", "/refund"])(
    "%s opens the main site",
    (p) => {
      at(p);
      expect(screen.getByText("MAIN ROUTES")).toBeInTheDocument();
    }
  );

  it.each(["/GNW1J8", "/gnw1j8/product/16", "/product/16", "/cart", "/checkout", "/order-track", "/support"])("%s opens the customer shop", (p) => {
    at(p);
    expect(screen.getByText("SHOP ROUTES")).toBeInTheDocument();
  });
});

describe("useShopCode and shop site detection", () => {
  const wrap = (path) => ({ children }) => (
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="*" element={children} />
        <Route path="/:shopCode" element={children} />
        <Route path="/:shopCode/product/:productId" element={children} />
      </Routes>
    </MemoryRouter>
  );

  it.each([
    ["gnw1j8.qshopn.com", true],
    ["gnw1j8.localhost", true],
    ["www.qshopn.com", false],
    ["app.qshopn.com", false],
    ["admin.qshopn.com", false],
    ["www.localhost", false],
    ["localhost", false],
    ["qshopn.com", false],
  ])("isSubdomainHost(%s) is %s", (host, expected) => {
    expect(isSubdomainHost(host)).toBe(expected);
  });

  it("uses the code in the address first (and keeps it for later pages)", () => {
    window.history.pushState({}, "", "/gnw1j8");
    const { result } = renderHook(() => useShopCode(), { wrapper: wrap("/gnw1j8") });
    expect(result.current).toBe("GNW1J8");
    expect(sessionStorage.getItem("activeShopCode")).toBe("GNW1J8");
  });

  it("does not treat page names (product, checkout, order-track...) as a shop code", () => {
    window.history.pushState({}, "", "/checkout");
    sessionStorage.setItem("activeShopCode", "KEPT01");
    const { result } = renderHook(() => useShopCode(), { wrapper: wrap("/checkout") });
    expect(result.current).toBe("KEPT01");
  });

  it("uses the shop code passed with the page when the address has none", () => {
    window.history.pushState({}, "", "/product/5");
    const w = ({ children }) => (
      <MemoryRouter initialEntries={[{ pathname: "/product/5", state: { shopCode: "st1" } }]}>
        <Routes>
          <Route path="*" element={children} />
        </Routes>
      </MemoryRouter>
    );
    const { result } = renderHook(() => useShopCode(), { wrapper: w });
    expect(result.current).toBe("ST1");
    expect(sessionStorage.getItem("activeShopCode")).toBe("ST1");
  });

  it("falls back to the saved session code, then the saved owner shop code, then nothing", () => {
    window.history.pushState({}, "", "/support");
    sessionStorage.setItem("activeShopCode", "SESS01");
    localStorage.setItem("shopCode", "LOCAL1");
    let r = renderHook(() => useShopCode(), { wrapper: wrap("/support") });
    expect(r.result.current).toBe("SESS01");
    sessionStorage.clear();
    r = renderHook(() => useShopCode(), { wrapper: wrap("/support") });
    expect(r.result.current).toBe("LOCAL1");
    localStorage.clear();
    r = renderHook(() => useShopCode(), { wrapper: wrap("/support") });
    expect(r.result.current).toBeNull();
  });

  // FIXED (was a known issue): "cart" is missing from the list of page names. On a local address such as localhost:5173/cart
  // the word "cart" is taken as the shop code "CART" and saved as the active shop.
  it("does not treat the cart page as a shop code", () => {
    window.history.pushState({}, "", "/cart");
    const { result } = renderHook(() => useShopCode(), { wrapper: wrap("/cart") });
    expect(result.current).not.toBe("CART");
  });

  // OBSERVATION: the rule for "is this a shop site" is written twice (App.jsx and useShopCode.js) with different page lists.
  // App.jsx lists 10 names, useShopCode.js lists 16, so the two can disagree.
  it("keeps two separate lists of page names in App.jsx and useShopCode.js", async () => {
    const fs = await import("node:fs");
    const app = fs.readFileSync("src/App.jsx", "utf8");
    const hook = fs.readFileSync("src/lib/useShopCode.js", "utf8");
    expect(app).toMatch(/systemRoutes\s*=/);
    expect(hook).toMatch(/SHOP_SUB_ROUTES\s*=/);
  });
});

describe("Query cache and keys", () => {
  it("keeps data fresh for 5 minutes and in memory for 30, with one retry and no refetch on focus", () => {
    const d = createAppQueryClient().getDefaultOptions().queries;
    expect(d.staleTime).toBe(5 * 60 * 1000);
    expect(d.gcTime).toBe(30 * 60 * 1000);
    expect(d.retry).toBe(1);
    expect(d.refetchOnWindowFocus).toBe(false);
  });

  it("shares one app-wide client", () => {
    expect(queryClient).toBeDefined();
    expect(queryClient.getDefaultOptions().queries.retry).toBe(1);
  });

  it("builds owner keys", () => {
    expect(queryKeys.owner.shop).toEqual(["owner", "shop"]);
    expect(queryKeys.owner.product(12)).toEqual(["owner", "products", "12"]);
    expect(queryKeys.owner.all).toEqual(["owner"]);
  });

  it("builds shop keys per shop code and review keys per product", () => {
    expect(queryKeys.publicShop.shop("ABC")).toEqual(["public", "ABC", "shop"]);
    expect(queryKeys.publicShop.products("ABC")).toEqual(["public", "ABC", "products"]);
    expect(queryKeys.publicShop.reviews(5)).toEqual(["public", "reviews", "5"]);
  });

  it("keeps different shops' cached data apart", () => {
    expect(queryKeys.publicShop.shop("A")).not.toEqual(queryKeys.publicShop.shop("B"));
  });
});
