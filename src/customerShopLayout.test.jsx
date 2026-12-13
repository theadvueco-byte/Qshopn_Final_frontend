import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import api from "@/lib/axios";
import { ShopContext, useShop } from "@/components/publicshop/ShopContext";
import ShopHeader from "@/components/publicshop/ShopHeader";
import ShopFooter from "@/components/publicshop/ShopFooter";
import ShopLayout from "@/pages/publicpage/ShopLayout";
import { isSubdomainHost } from "@/lib/useShopCode";

vi.mock("@/lib/axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    defaults: { withCredentials: true },
    interceptors: { request: { handlers: [] }, response: { handlers: [] } },
  },
}));

const baseShop = {
  publicCode: "ABC123",
  shopName: "My Cool Shop",
  active: true,
  shortBio: "Fresh every day",
  ownerName: "Asha",
  category: "Grocery",
  fullAddress: "12 Main Street, Chennai",
  whatsappNumber: "9876543210",
  instagramId: "mycoolshop",
  location: "13.08,80.27",
  shopLogoUrl: "https://cdn.test/logo.png",
};

function LocationProbe() {
  const loc = useLocation();
  return <div data-testid="location">{loc.pathname}</div>;
}

function newClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
}

/** Renders children inside router + react-query + (optional) ShopContext. */
function renderShop(ui, { shop = baseShop, features = [], search = "", setSearch = vi.fn(), initial = "/" } = {}) {
  const value = { shop, features, search, setSearch, loadingFeatures: false };
  const utils = render(
    <QueryClientProvider client={newClient()}>
      <MemoryRouter initialEntries={[initial]}>
        <ShopContext.Provider value={value}>
          {ui}
          <LocationProbe />
        </ShopContext.Provider>
      </MemoryRouter>
    </QueryClientProvider>
  );
  return { ...utils, setSearch };
}

/** Route-aware api.get mock. */
function mockApi(routes) {
  api.get.mockImplementation((url) => {
    for (const [key, val] of Object.entries(routes)) {
      if (url.endsWith(key)) {
        return val instanceof Error ? Promise.reject(val) : Promise.resolve({ data: val });
      }
    }
    return Promise.reject(new Error(`unmocked ${url}`));
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  localStorage.clear();
  global.URL.createObjectURL = vi.fn(() => "blob:qr");
  mockApi({ "/offer": { active: false }, "/features": { features: [] }, "/qr": new Blob(["x"]) });
});

/* ------------------------------------------------------------------ */
describe("ShopContext", () => {
  it("useShop returns null outside a provider and the value inside one", () => {
    function Probe() {
      const v = useShop();
      return <div>{v ? v.shop.shopName : "none"}</div>;
    }
    const { unmount } = render(<Probe />);
    expect(screen.getByText("none")).toBeInTheDocument();
    unmount();
    render(
      <ShopContext.Provider value={{ shop: { shopName: "Acme" } }}>
        <Probe />
      </ShopContext.Provider>
    );
    expect(screen.getByText("Acme")).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("isSubdomainHost", () => {
  it.each([
    ["abc123.qshopn.com", true],
    ["abc123.localhost", true],
    ["www.qshopn.com", false],
    ["app.qshopn.com", false],
    ["admin.qshopn.com", false],
    ["qshopn.com", false],
    ["localhost", false],
    ["www.localhost", false],
  ])("%s -> %s", (host, expected) => {
    expect(isSubdomainHost(host)).toBe(expected);
  });
});

/* ------------------------------------------------------------------ */
describe("ShopHeader", () => {
  it("shows the shop name, short bio and an Open badge for an active shop", () => {
    renderShop(<ShopHeader />);
    expect(screen.getAllByText("My Cool Shop").length).toBeGreaterThan(0);
    expect(screen.getByText("Fresh every day")).toBeInTheDocument();
    expect(screen.getByText("Open")).toBeInTheDocument();
  });

  it("shows a Closed badge for an inactive shop", () => {
    renderShop(<ShopHeader />, { shop: { ...baseShop, active: false } });
    expect(screen.getByText("Closed")).toBeInTheDocument();
    expect(screen.queryByText("Open")).toBeNull();
  });

  it("falls back to 'Store' when no shop name is available", () => {
    renderShop(<ShopHeader />, { shop: { publicCode: "ABC123", active: true } });
    expect(screen.getAllByText("Store").length).toBeGreaterThan(0);
  });

  it("shows the logo only when the BRANDING_BASIC feature is enabled", () => {
    const { unmount } = renderShop(<ShopHeader />, { features: [] });
    expect(screen.queryByAltText("My Cool Shop Logo")).toBeNull();
    unmount();
    renderShop(<ShopHeader />, { features: ["BRANDING_BASIC"] });
    expect(screen.getByAltText("My Cool Shop Logo")).toHaveAttribute("src", baseShop.shopLogoUrl);
  });

  it("treats feature names case-insensitively", () => {
    renderShop(<ShopHeader />, { features: ["branding_basic"] });
    expect(screen.getByAltText("My Cool Shop Logo")).toBeInTheDocument();
  });

  it("shows the map link only with BRANDING_BASIC and a location", () => {
    const { unmount } = renderShop(<ShopHeader />, { features: [] });
    expect(screen.queryByTitle("View Shop Location")).toBeNull();
    unmount();
    renderShop(<ShopHeader />, { features: ["BRANDING_BASIC"] });
    expect(screen.getByTitle("View Shop Location")).toHaveAttribute(
      "href",
      "https://www.google.com/maps?q=13.08,80.27"
    );
  });

  it("shows WhatsApp and Instagram only with BRANDING_SOCIAL", () => {
    const { unmount } = renderShop(<ShopHeader />, { features: [] });
    expect(screen.queryByLabelText("WhatsApp")).toBeNull();
    expect(screen.queryByLabelText("Instagram")).toBeNull();
    unmount();
    renderShop(<ShopHeader />, { features: ["BRANDING_SOCIAL"] });
    expect(screen.getByLabelText("WhatsApp").getAttribute("href")).toMatch(/^https:\/\/wa\.me\/919876543210\?text=/);
    expect(screen.getByLabelText("Instagram")).toHaveAttribute("href", "https://instagram.com/mycoolshop");
  });

  it("hides WhatsApp when the shop has no WhatsApp number", () => {
    renderShop(<ShopHeader />, {
      shop: { ...baseShop, whatsappNumber: "" },
      features: ["BRANDING_SOCIAL"],
    });
    expect(screen.queryByLabelText("WhatsApp")).toBeNull();
  });

  it("builds navigation links from the shop code", () => {
    renderShop(<ShopHeader />);
    const hrefs = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/ABC123");
    expect(hrefs).toContain("/ABC123/order-track");
    expect(hrefs).toContain("/ABC123/support");
  });

  it("Cart button navigates to the shop cart", () => {
    renderShop(<ShopHeader />);
    fireEvent.click(screen.getByLabelText("View cart"));
    expect(screen.getByTestId("location")).toHaveTextContent("/ABC123/cart");
  });

  it("search inputs report typing through setSearch and have a shop-specific placeholder", () => {
    const { setSearch } = renderShop(<ShopHeader />);
    const inputs = screen.getAllByPlaceholderText("Search products in My Cool Shop...");
    expect(inputs).toHaveLength(2); // desktop + mobile row
    fireEvent.change(inputs[0], { target: { value: "rice" } });
    expect(setSearch).toHaveBeenCalledWith("rice");
  });

  it("shows a Clear search button when a query exists and clears it", () => {
    const { setSearch } = renderShop(<ShopHeader />, { search: "rice" });
    fireEvent.click(screen.getAllByLabelText("Clear search")[0]);
    expect(setSearch).toHaveBeenCalledWith("");
  });

  it("does not show Clear search when the query is empty", () => {
    renderShop(<ShopHeader />, { search: "" });
    expect(screen.queryByLabelText("Clear search")).toBeNull();
  });

  it("shows the default 10% OFF deal when no premium offer is active", async () => {
    renderShop(<ShopHeader />);
    expect(await screen.findByText("10% OFF")).toBeInTheDocument();
  });

  it("shows the configured offer percentage when an offer is active", async () => {
    mockApi({ "/offer": { active: true, offerPercent: 25 }, "/features": { features: [] } });
    renderShop(<ShopHeader />);
    expect(await screen.findByText("25% OFF")).toBeInTheDocument();
  });

  it("keeps the default deal when the offer API fails", async () => {
    mockApi({ "/offer": new Error("boom") });
    renderShop(<ShopHeader />);
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/public/ABC123/offer"));
    expect(screen.getByText("10% OFF")).toBeInTheDocument();
  });

  it("opens and closes the mobile drawer", () => {
    renderShop(<ShopHeader />);
    expect(screen.queryByLabelText("Close menu")).toBeNull();
    fireEvent.click(screen.getByLabelText("Open menu"));
    const close = screen.getByLabelText("Close menu");
    expect(screen.getByText("Powered by")).toBeInTheDocument();
    fireEvent.click(close);
    expect(screen.queryByLabelText("Close menu")).toBeNull();
  });

  it("drawer shows Open Now status and closes after choosing a nav item", () => {
    renderShop(<ShopHeader />);
    fireEvent.click(screen.getByLabelText("Open menu"));
    expect(screen.getByText("Open Now")).toBeInTheDocument();
    const drawer = screen.getByLabelText("Close menu").closest("div.bg-white");
    fireEvent.click(within(drawer).getByText("Orders"));
    expect(screen.getByTestId("location")).toHaveTextContent("/ABC123/order-track");
    expect(screen.queryByLabelText("Close menu")).toBeNull();
  });

  it("drawer shows 'Closed' for an inactive shop", () => {
    renderShop(<ShopHeader />, { shop: { ...baseShop, active: false } });
    fireEvent.click(screen.getByLabelText("Open menu"));
    // one badge in the header, one in the drawer
    expect(screen.getAllByText("Closed")).toHaveLength(2);
  });

  it("drawer lists store info links only for enabled features", () => {
    renderShop(<ShopHeader />, { features: ["BRANDING_BASIC", "BRANDING_SOCIAL"] });
    fireEvent.click(screen.getByLabelText("Open menu"));
    expect(screen.getByText("Store Info")).toBeInTheDocument();
    expect(screen.getByText("Store Location")).toBeInTheDocument();
    expect(screen.getByText("WhatsApp Chat")).toBeInTheDocument();
    expect(screen.getByText("Instagram")).toBeInTheDocument();
  });

  it("clicking the drawer backdrop closes it", () => {
    const { container } = renderShop(<ShopHeader />);
    fireEvent.click(screen.getByLabelText("Open menu"));
    fireEvent.click(container.querySelector(".bg-black\\/40"));
    expect(screen.queryByLabelText("Close menu")).toBeNull();
  });

  it("renders safely without any ShopContext provider", () => {
    render(
      <QueryClientProvider client={newClient()}>
        <MemoryRouter>
          <ShopHeader />
        </MemoryRouter>
      </QueryClientProvider>
    );
    expect(screen.getAllByText("Store").length).toBeGreaterThan(0);
  });
});

/* ------------------------------------------------------------------ */
describe("ShopFooter", () => {
  it("shows shop details: name, category, code, bio, owner and address", async () => {
    mockApi({ "/features": { features: [] }, "/qr": new Blob(["x"]) });
    renderShop(<ShopFooter />);
    expect(screen.getByText("My Cool Shop")).toBeInTheDocument();
    expect(screen.getByText("Grocery")).toBeInTheDocument();
    expect(screen.getByText("ABC123")).toBeInTheDocument();
    expect(screen.getByText("Fresh every day")).toBeInTheDocument();
    expect(screen.getByText("Asha")).toBeInTheDocument();
    expect(screen.getByText("12 Main Street, Chennai")).toBeInTheDocument();
    await waitFor(() => expect(api.get).toHaveBeenCalled());
  });

  it("fetches features and the QR for the shop's public code", async () => {
    mockApi({ "/features": { features: [] }, "/qr": new Blob(["x"]) });
    renderShop(<ShopFooter />);
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith("/api/public/ABC123/features");
      expect(api.get).toHaveBeenCalledWith("/api/public/ABC123/qr", { responseType: "blob" });
    });
  });

  it("Share link points at the shop's public subdomain", async () => {
    renderShop(<ShopFooter />);
    const share = screen.getByText("Share").closest("a");
    expect(share).toHaveAttribute("href", "https://ABC123.qshopn.com");
    expect(share).toHaveAttribute("target", "_blank");
    expect(share).toHaveAttribute("rel", expect.stringContaining("noopener"));
    await waitFor(() => expect(api.get).toHaveBeenCalled());
  });

  it("hides logo, social links and contact number without the matching features", async () => {
    mockApi({ "/features": { features: [] }, "/qr": new Blob(["x"]) });
    const { container } = renderShop(<ShopFooter />);
    await waitFor(() => expect(api.get).toHaveBeenCalledTimes(2));
    expect(screen.queryByAltText("My Cool Shop")).toBeNull();
    expect(screen.queryByText("Contact Number")).toBeNull();
    expect(container.querySelector('a[href^="https://wa.me"]')).toBeNull();
  });

  it("shows logo, WhatsApp and contact number when features are enabled", async () => {
    mockApi({ "/features": { features: ["BRANDING_BASIC", "BRANDING_SOCIAL"] }, "/qr": new Blob(["x"]) });
    const { container } = renderShop(<ShopFooter />);
    expect(await screen.findByAltText("My Cool Shop")).toHaveAttribute("src", baseShop.shopLogoUrl);
    expect(screen.getByText("Contact Number")).toBeInTheDocument();
    expect(screen.getByText("9876543210").closest("a")).toHaveAttribute("href", "tel:9876543210");
    expect(container.querySelector('a[href^="https://wa.me/919876543210"]')).not.toBeNull();
  });

  it("uses a placeholder logo when the shop has no logo", async () => {
    mockApi({ "/features": { features: ["BRANDING_BASIC"] }, "/qr": new Blob(["x"]) });
    renderShop(<ShopFooter />, { shop: { ...baseShop, shopLogoUrl: null } });
    expect(await screen.findByAltText("My Cool Shop")).toHaveAttribute("src", "/placeholder-logo.png");
  });

  it("treats a features API failure as 'no optional features'", async () => {
    mockApi({ "/features": new Error("boom"), "/qr": new Blob(["x"]) });
    renderShop(<ShopFooter />);
    await waitFor(() => expect(api.get).toHaveBeenCalledTimes(2));
    expect(screen.queryByText("Contact Number")).toBeNull();
  });

  it("does not crash when the QR request fails", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    mockApi({ "/features": { features: [] }, "/qr": new Error("boom") });
    renderShop(<ShopFooter />);
    await waitFor(() => expect(err).toHaveBeenCalled());
    expect(screen.getByText("Shop Details")).toBeInTheDocument();
    err.mockRestore();
  });

  it("shows quick links to Home, Orders, Support and Raise Tickets", async () => {
    renderShop(<ShopFooter />);
    expect(screen.getByText("Home").closest("a")).toHaveAttribute("href", "/");
    expect(screen.getByText("Orders").closest("a")).toHaveAttribute("href", "/order-track");
    expect(screen.getByText("Support").closest("a")).toHaveAttribute("href", "/support");
    expect(screen.getByText("Raise Tickets").closest("a")).toHaveAttribute("href", "/support");
    await waitFor(() => expect(api.get).toHaveBeenCalled());
  });

  it("shows the current year in the copyright line", async () => {
    renderShop(<ShopFooter />);
    expect(screen.getByText(new RegExp(String(new Date().getFullYear())))).toBeInTheDocument();
    await waitFor(() => expect(api.get).toHaveBeenCalled());
  });
});

/* ------------------------------------------------------------------ */
describe("ShopLayout", () => {
  function renderLayout({ initial = "/", code = "ABC123" } = {}) {
    if (code) sessionStorage.setItem("activeShopCode", code);
    return render(
      <QueryClientProvider client={newClient()}>
        <MemoryRouter initialEntries={[initial]}>
          <Routes>
            <Route
              path="*"
              element={
                <>
                  <ShopLayout>
                    <div>PAGE CONTENT</div>
                  </ShopLayout>
                  <LocationProbe />
                </>
              }
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );
  }

  it("shows a loading state first, then header, content and footer", async () => {
    mockApi({ "/api/public/ABC123": baseShop, "/features": { features: [] }, "/qr": new Blob(["x"]) });
    renderLayout();
    expect(screen.getByText(/Loading shop/)).toBeInTheDocument();
    expect(await screen.findByText("PAGE CONTENT")).toBeInTheDocument();
    expect(screen.getAllByText("My Cool Shop").length).toBeGreaterThan(0);
    expect(screen.getByText("Shop Details")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/api/public/ABC123");
  });

  it("shows the 'temporarily unavailable' page when the shop request fails", async () => {
    mockApi({ "/api/public/ABC123": new Error("404"), "/features": { features: [] } });
    renderLayout();
    expect(await screen.findByText("This shop is temporarily unavailable")).toBeInTheDocument();
    expect(screen.queryByText("PAGE CONTENT")).toBeNull();
  });

  it("shows the 'temporarily unavailable' page when no shop code can be resolved", async () => {
    renderLayout({ code: null });
    expect(await screen.findByText("This shop is temporarily unavailable")).toBeInTheDocument();
    expect(api.get).not.toHaveBeenCalledWith(expect.stringContaining("/api/public/"));
  });

  it("still renders the shop when the features request fails", async () => {
    mockApi({ "/api/public/ABC123": baseShop, "/features": new Error("boom"), "/qr": new Blob(["x"]) });
    renderLayout();
    expect(await screen.findByText("PAGE CONTENT")).toBeInTheDocument();
  });

  it("redirects '/' to the slugified shop name when the SHOP_NAME feature is on", async () => {
    mockApi({
      "/api/public/ABC123": baseShop,
      "/features": { features: ["SHOP_NAME"] },
      "/qr": new Blob(["x"]),
    });
    renderLayout({ initial: "/" });
    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/my-cool-shop"));
  });

  it("does not redirect without the SHOP_NAME feature", async () => {
    mockApi({ "/api/public/ABC123": baseShop, "/features": { features: [] }, "/qr": new Blob(["x"]) });
    renderLayout({ initial: "/" });
    await screen.findByText("PAGE CONTENT");
    expect(screen.getByTestId("location")).toHaveTextContent("/");
    expect(screen.getByTestId("location").textContent).toBe("/");
  });
});
