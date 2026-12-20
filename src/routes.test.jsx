import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import useShopCode, { isSubdomainHost } from "./lib/useShopCode";
import ProtectedRoute from "./lib/ProtectedRoute";
import api from "./lib/axios";

vi.mock("./lib/axios", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    defaults: { withCredentials: true },
    interceptors: { request: { handlers: [] }, response: { handlers: [] } },
  },
}));

function ShopCodeProbe() {
  const code = useShopCode();
  return <div data-testid="shop-code">{code || "NONE"}</div>;
}

describe("Routing & useShopCode", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.clearAllMocks();
  });

  it("detects subdomain hosts in production and localhost", () => {
    expect(isSubdomainHost("gnw1j8.qshopn.com")).toBe(true);
    expect(isSubdomainHost("gnw1j8.localhost")).toBe(true);
    expect(isSubdomainHost("www.qshopn.com")).toBe(false);
    expect(isSubdomainHost("localhost")).toBe(false);
  });

  it("treats free hosting links (Vercel, Netlify) as the main site, not a shop", () => {
    expect(isSubdomainHost("qshopn-final-frontend.vercel.app")).toBe(false);
    expect(isSubdomainHost("my-app.netlify.app")).toBe(false);
    expect(isSubdomainHost("branch-xyz-advues-projects.vercel.app")).toBe(false);
    // real shop links still work
    expect(isSubdomainHost("gnw1j8.qshopn.com")).toBe(true);
  });

  it("extracts shopCode from route params and caches activeShopCode", () => {
    render(
      <MemoryRouter initialEntries={["/gnw1j8/product/16"]}>
        <Routes>
          <Route path="/:shopCode/product/:productId" element={<ShopCodeProbe />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByTestId("shop-code")).toHaveTextContent("GNW1J8");
    expect(sessionStorage.getItem("activeShopCode")).toBe("GNW1J8");
  });

  it("falls back to location.state.shopCode or sessionStorage on /product/:id", () => {
    sessionStorage.setItem("activeShopCode", "CACHED1");
    render(
      <MemoryRouter initialEntries={["/product/16"]}>
        <Routes>
          <Route path="/product/:productId" element={<ShopCodeProbe />} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByTestId("shop-code")).toHaveTextContent("CACHED1");
  });

  it("redirects unauthenticated ADMIN route to /admin/login", async () => {
    api.get.mockRejectedValueOnce(new Error("Unauthorized"));

    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <Routes>
          <Route path="/admin/login" element={<div>Admin Login Screen</div>} />
          <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
            <Route path="/admin" element={<div>Admin Home</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Admin Login Screen")).toBeInTheDocument();
    });
  });

  it("allows authenticated CLIENT user into ProtectedRoute", async () => {
    api.get.mockResolvedValueOnce({ data: { email: "owner@qshopn.com" } });
    localStorage.setItem("role", "CLIENT");

    render(
      <MemoryRouter initialEntries={["/owner/home"]}>
        <Routes>
          <Route path="/login" element={<div>Owner Login Screen</div>} />
          <Route element={<ProtectedRoute allowedRoles={["CLIENT"]} />}>
            <Route path="/owner/home" element={<div>Owner Home</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Owner Home")).toBeInTheDocument();
    });
  });
});
