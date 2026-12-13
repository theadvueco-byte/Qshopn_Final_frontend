import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import api from "@/lib/axios";
import ShopPage from "@/pages/publicpage/ShopPage";
import ProductGrid from "@/components/publicshop/ProductGrid";
import { ShopContext } from "@/components/publicshop/ShopContext";
import { SkeletonCard } from "@/components/SkeletonCard";

vi.mock("@/lib/axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    defaults: { withCredentials: true },
    interceptors: { request: { handlers: [] }, response: { handlers: [] } },
  },
}));

// Radix Select needs pointer APIs jsdom lacks, so use a simple stand-in that keeps the same props.
vi.mock("@/components/ui/select", async () => {
  const React = await import("react");
  const Ctx = React.createContext({});
  return {
    Select: ({ value, onValueChange, children }) => (
      <Ctx.Provider value={{ value, onValueChange }}>
        <div data-testid="select" data-value={value}>{children}</div>
      </Ctx.Provider>
    ),
    SelectTrigger: ({ children }) => <div>{children}</div>,
    SelectValue: ({ placeholder }) => <span>{placeholder}</span>,
    SelectContent: ({ children }) => <div>{children}</div>,
    SelectItem: ({ value, children }) => {
      const ctx = React.useContext(Ctx);
      return (
        <button type="button" data-option={value} onClick={() => ctx.onValueChange(value)}>
          {children}
        </button>
      );
    },
  };
});

// Cart and offers have their own modules (39, 37): stub them here.
vi.mock("@/components/publicshop/CardPanel", () => ({
  default: ({ cartItems }) => <div data-testid="cart-panel">CART:{cartItems.length}</div>,
}));
vi.mock("@/components/publicshop/OffersSection", () => ({
  default: ({ shop }) => <div data-testid="offers">OFFERS:{shop?.shopName}</div>,
}));

const shop = { publicCode: "ABC123", shopName: "My Cool Shop", active: true };
const categories = [
  { id: 1, name: "Grocery" },
  { id: 2, name: "Care" },
];
const products = [
  { id: 1, name: "Rice", sellingPrice: 100, categoryId: 1, allowUpi: true, allowCod: false, bestSeller: false, offerPercent: 5, imageUrls: ["/rice.png"] },
  { id: 2, name: "Soap", sellingPrice: 50, categoryId: 2, allowUpi: false, allowCod: true, bestSeller: true, offerPercent: 25, imageUrls: [] },
  { id: 3, name: "Oil", sellingPrice: 200, categoryId: 1, allowUpi: true, allowCod: true, bestSeller: false, offerPercent: 35, imageUrls: ["/oil.png"] },
];

function LocationProbe() {
  const loc = useLocation();
  return <div data-testid="location">{loc.pathname}</div>;
}

function mockApi(overrides = {}) {
  const routes = {
    "/api/public/ABC123": shop,
    "/features": { features: [] },
    "/offer": { active: false },
    "/qr": new Blob(["x"]),
    "/categories": categories,
    "/products": products,
    ...overrides,
  };
  api.get.mockImplementation((url) => {
    for (const [key, val] of Object.entries(routes)) {
      if (url.endsWith(key)) {
        return val instanceof Error ? Promise.reject(val) : Promise.resolve({ data: val });
      }
    }
    return Promise.reject(new Error(`unmocked ${url}`));
  });
}

function renderPage() {
  sessionStorage.setItem("activeShopCode", "ABC123");
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="*" element={<><ShopPage /><LocationProbe /></>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const names = () => ["Rice", "Soap", "Oil"].filter((n) => screen.queryByText(n));
const orderOnPage = () =>
  screen
    .queryAllByRole("heading", { level: 3 })
    .map((h) => h.textContent)
    .filter((t) => ["Rice", "Soap", "Oil"].includes(t));
const click = (text, index = 0) => fireEvent.click(screen.getAllByText(text)[index]);
// "Bestseller" is both a sort option and a filter toggle; pick the toggle button.
const clickBestsellerFilter = () =>
  fireEvent.click(screen.getAllByText("Bestseller").find((el) => el.tagName === "BUTTON" && !el.dataset.option));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  global.URL.createObjectURL = vi.fn(() => "blob:qr");
  mockApi();
});

/* ------------------------------------------------------------------ */
describe("ShopPage - loading products", () => {
  it("requests categories and products for the shop and lists every product", async () => {
    renderPage();
    expect(await screen.findByText("Rice")).toBeInTheDocument();
    expect(names()).toEqual(["Rice", "Soap", "Oil"]);
    expect(api.get).toHaveBeenCalledWith("/api/public/ABC123/categories");
    expect(api.get).toHaveBeenCalledWith("/api/public/ABC123/products");
  });

  it("renders the cart panel and offers section", async () => {
    renderPage();
    await screen.findByText("Rice");
    expect(screen.getByTestId("cart-panel")).toBeInTheDocument();
    expect(screen.getByTestId("offers")).toHaveTextContent("OFFERS:My Cool Shop");
  });

  it("restores the saved cart for this shop from localStorage", async () => {
    localStorage.setItem("cart_ABC123", JSON.stringify([{ id: 1 }, { id: 2 }]));
    renderPage();
    await screen.findByText("Rice");
    expect(screen.getByTestId("cart-panel")).toHaveTextContent("CART:2");
  });

  it("ignores a corrupted saved cart", async () => {
    localStorage.setItem("cart_ABC123", "not json");
    renderPage();
    await screen.findByText("Rice");
    expect(screen.getByTestId("cart-panel")).toHaveTextContent("CART:0");
  });

  it("saves the cart back to localStorage under the shop code", async () => {
    renderPage();
    await screen.findByText("Rice");
    expect(localStorage.getItem("cart_ABC123")).toBe("[]");
  });

  it("shows the 'Shop Temporarily Closed' screen when the products API says the shop is unavailable", async () => {
    mockApi({ "/products": Object.assign(new Error("x"), { response: { data: { message: "Shop is temporarily unavailable" } } }) });
    renderPage();
    expect(await screen.findByText("Shop Temporarily Closed")).toBeInTheDocument();
    expect(screen.queryByText("Rice")).toBeNull();
  });

  it("shows the same closed screen for any other products error", async () => {
    mockApi({ "/products": new Error("500") });
    renderPage();
    expect(await screen.findByText("Shop Temporarily Closed")).toBeInTheDocument();
  });

  it("shows an empty-state message when the shop has no products", async () => {
    mockApi({ "/products": [] });
    renderPage();
    expect(await screen.findByText(/No products found/)).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("ShopPage - hero banner", () => {
  it("shows the first banner image when the shop has a banner", async () => {
    mockApi({ "/api/public/ABC123": { ...shop, shopBannerUrl: "/a.png,/b.png" } });
    renderPage();
    const banner = await screen.findByAltText("My Cool Shop");
    expect(banner).toHaveAttribute("src", "/a.png");
  });

  it("hides the hero banner when it is already one of the offer banners", async () => {
    mockApi({ "/api/public/ABC123": { ...shop, shopBannerUrl: "/a.png", offerBanners: ["/a.png"] } });
    renderPage();
    await screen.findByText("Rice");
    expect(screen.queryByAltText("My Cool Shop")).toBeNull();
  });

  it("shows no banner when the shop has none", async () => {
    renderPage();
    await screen.findByText("Rice");
    expect(screen.queryByAltText("My Cool Shop")).toBeNull();
  });
});

/* ------------------------------------------------------------------ */
describe("ShopPage - category filter", () => {
  it("filters products by the chosen category and shows a result banner", async () => {
    renderPage();
    await screen.findByText("Rice");
    click("Grocery");
    await waitFor(() => expect(names()).toEqual(["Rice", "Oil"]));
    expect(screen.getByText(/Showing/)).toHaveTextContent("Showing 2 items in Grocery");
  });

  it("uses the singular 'item' for a single result", async () => {
    renderPage();
    await screen.findByText("Rice");
    click("Care");
    await waitFor(() => expect(names()).toEqual(["Soap"]));
    expect(screen.getByText(/Showing/)).toHaveTextContent("Showing 1 item in Care");
  });

  it("Clear in the banner returns to all products", async () => {
    renderPage();
    await screen.findByText("Rice");
    click("Grocery");
    await waitFor(() => expect(names()).toEqual(["Rice", "Oil"]));
    fireEvent.click(screen.getByText("Clear"));
    await waitFor(() => expect(names()).toEqual(["Rice", "Soap", "Oil"]));
    expect(screen.queryByText(/Showing/)).toBeNull();
  });

  it("'All Products' resets the category", async () => {
    renderPage();
    await screen.findByText("Rice");
    click("Care");
    await waitFor(() => expect(names()).toEqual(["Soap"]));
    click("All Products");
    await waitFor(() => expect(names()).toEqual(["Rice", "Soap", "Oil"]));
  });

  it("shows only 6 categories in the bar plus a '+N more' button", async () => {
    const many = Array.from({ length: 8 }, (_, i) => ({ id: 100 + i, name: `Cat${i + 1}` }));
    mockApi({ "/categories": many });
    renderPage();
    await screen.findByText("Rice");
    expect(screen.getAllByText("Cat6").length).toBeGreaterThan(0);
    expect(screen.queryByText("Cat7")).toBeNull();
    expect(screen.getAllByText("+2 more").length).toBeGreaterThan(0);
  });
});

/* ------------------------------------------------------------------ */
describe("ShopPage - payment, bestseller and discount filters", () => {
  it("UPI filter keeps only UPI-enabled products", async () => {
    renderPage();
    await screen.findByText("Rice");
    click("UPI");
    await waitFor(() => expect(names()).toEqual(["Rice", "Oil"]));
  });

  it("COD filter keeps only COD-enabled products", async () => {
    renderPage();
    await screen.findByText("Rice");
    click("COD");
    await waitFor(() => expect(names()).toEqual(["Soap", "Oil"]));
  });

  it("UPI and COD together keep products that allow both", async () => {
    renderPage();
    await screen.findByText("Rice");
    click("UPI");
    click("COD");
    await waitFor(() => expect(names()).toEqual(["Oil"]));
  });

  it("Bestseller filter keeps only best sellers", async () => {
    renderPage();
    await screen.findByText("Rice");
    clickBestsellerFilter();
    await waitFor(() => expect(names()).toEqual(["Soap"]));
  });

  it("toggling a filter twice turns it off", async () => {
    renderPage();
    await screen.findByText("Rice");
    click("UPI");
    await waitFor(() => expect(names()).toEqual(["Rice", "Oil"]));
    click("UPI");
    await waitFor(() => expect(names()).toEqual(["Rice", "Soap", "Oil"]));
  });

  it.each([
    ["10% & above", ["Soap", "Oil"]],
    ["20% & above", ["Soap", "Oil"]],
    ["30% & above", ["Oil"]],
  ])("discount filter '%s'", async (label, expected) => {
    renderPage();
    await screen.findByText("Rice");
    click(label);
    await waitFor(() => expect(names()).toEqual(expected));
  });

  it("choosing the 'Discount' option clears the discount filter", async () => {
    renderPage();
    await screen.findByText("Rice");
    click("30% & above");
    await waitFor(() => expect(names()).toEqual(["Oil"]));
    fireEvent.click(document.querySelector('[data-option="all"]'));
    await waitFor(() => expect(names()).toEqual(["Rice", "Soap", "Oil"]));
  });

  it("shows the empty message when filters match nothing", async () => {
    renderPage();
    await screen.findByText("Rice");
    click("UPI");
    clickBestsellerFilter();
    expect(await screen.findByText(/No products found/)).toBeInTheDocument();
  });

  it("the 'All' button badge counts active filters", async () => {
    renderPage();
    await screen.findByText("Rice");
    click("UPI");
    click("COD");
    const allBtn = screen.getAllByText("All")[0].closest("button");
    await waitFor(() => expect(within(allBtn).getByText("2")).toBeInTheDocument());
  });
});

/* ------------------------------------------------------------------ */
describe("ShopPage - sorting", () => {
  it("default order follows the API order", async () => {
    renderPage();
    await screen.findByText("Rice");
    expect(orderOnPage()).toEqual(["Rice", "Soap", "Oil"]);
  });

  it("Price: Low to High", async () => {
    renderPage();
    await screen.findByText("Rice");
    fireEvent.click(document.querySelector('[data-option="priceLowHigh"]'));
    await waitFor(() => expect(orderOnPage()).toEqual(["Soap", "Rice", "Oil"]));
  });

  it("Price: High to Low", async () => {
    renderPage();
    await screen.findByText("Rice");
    fireEvent.click(document.querySelector('[data-option="priceHighLow"]'));
    await waitFor(() => expect(orderOnPage()).toEqual(["Oil", "Rice", "Soap"]));
  });

  it("Bestseller sort puts best sellers first", async () => {
    renderPage();
    await screen.findByText("Rice");
    fireEvent.click(document.querySelector('[data-option="bestseller"]'));
    await waitFor(() => expect(orderOnPage()[0]).toBe("Soap"));
  });
});

/* ------------------------------------------------------------------ */
describe("ShopPage - header search and product selection", () => {
  it("typing in the header search filters products by name, ignoring case", async () => {
    renderPage();
    await screen.findByText("Rice");
    const box = screen.getAllByPlaceholderText(/Search products in My Cool Shop/)[0];
    fireEvent.change(box, { target: { value: "oIl" } });
    await waitFor(() => expect(names()).toEqual(["Oil"]));
  });

  it("search combines with a category filter", async () => {
    renderPage();
    await screen.findByText("Rice");
    click("Grocery");
    fireEvent.change(screen.getAllByPlaceholderText(/Search products/)[0], { target: { value: "ri" } });
    await waitFor(() => expect(names()).toEqual(["Rice"]));
  });

  it("clicking a product opens its detail page under the shop code", async () => {
    renderPage();
    fireEvent.click(await screen.findByText("Oil"));
    expect(screen.getByTestId("location")).toHaveTextContent("/ABC123/product/3");
  });
});

/* ------------------------------------------------------------------ */
describe("ShopPage - categories drawer", () => {
  const openDrawer = async () => {
    renderPage();
    await screen.findByText("Rice");
    click("All", 0);
    await screen.findByText("All Categories & Filters");
  };

  it("opens from the 'All' button and shows the category count", async () => {
    await openDrawer();
    expect(screen.getByText("Categories (2)")).toBeInTheDocument();
  });

  it("shows how many products each category has", async () => {
    await openDrawer();
    const drawer = screen.getByText("All Categories & Filters").closest("div.bg-white");
    const grocery = within(drawer).getByText("Grocery").closest("button");
    expect(within(grocery).getByText("2")).toBeInTheDocument();
    const allPill = within(drawer).getByText("All Products").closest("button");
    expect(within(allPill).getByText("3")).toBeInTheDocument();
  });

  it("selecting a category in the drawer filters and closes it", async () => {
    await openDrawer();
    const drawer = screen.getByText("All Categories & Filters").closest("div.bg-white");
    fireEvent.click(within(drawer).getByText("Care"));
    await waitFor(() => expect(names()).toEqual(["Soap"]));
    expect(screen.queryByText("All Categories & Filters")).toBeNull();
  });

  it("category search narrows the category list", async () => {
    await openDrawer();
    fireEvent.change(screen.getByPlaceholderText("Search categories..."), { target: { value: "gro" } });
    const drawer = screen.getByText("All Categories & Filters").closest("div.bg-white");
    expect(within(drawer).queryByText("Care")).toBeNull();
    expect(within(drawer).getByText("Grocery")).toBeInTheDocument();
  });

  it("drawer filter buttons apply filters", async () => {
    await openDrawer();
    fireEvent.click(screen.getByText("UPI Only"));
    await waitFor(() => expect(names()).toEqual(["Rice", "Oil"]));
  });

  it("Reset clears category, sort and filters", async () => {
    await openDrawer();
    fireEvent.click(screen.getByText("UPI Only"));
    fireEvent.click(screen.getByText("Bestseller", { selector: "button.w-full" }));
    await waitFor(() => expect(names()).toEqual([]));
    fireEvent.click(screen.getByText("Reset"));
    await waitFor(() => expect(names()).toEqual(["Rice", "Soap", "Oil"]));
  });

  it("Apply Filters closes the drawer and keeps the filters", async () => {
    await openDrawer();
    fireEvent.click(screen.getByText("COD Only"));
    fireEvent.click(screen.getByText("Apply Filters"));
    expect(screen.queryByText("All Categories & Filters")).toBeNull();
    await waitFor(() => expect(names()).toEqual(["Soap", "Oil"]));
  });

  it("the close button and the backdrop both close the drawer", async () => {
    await openDrawer();
    fireEvent.click(screen.getByLabelText("Close drawer"));
    expect(screen.queryByText("All Categories & Filters")).toBeNull();
    click("All", 0);
    const backdrop = (await screen.findByText("All Categories & Filters")).closest("div.fixed").querySelector(".bg-black\\/40");
    fireEvent.click(backdrop);
    expect(screen.queryByText("All Categories & Filters")).toBeNull();
  });
});

/* ------------------------------------------------------------------ */
describe("ProductGrid - cards", () => {
  const renderGrid = (list, search = "", onSelect = vi.fn()) => {
    render(
      <ShopContext.Provider value={{ search }}>
        <ProductGrid products={list} loading={false} onSelect={onSelect} />
      </ShopContext.Provider>
    );
    return onSelect;
  };

  it("shows price, M.R.P, savings and discount badge", () => {
    renderGrid([{ id: 1, name: "Pen", sellingPrice: 80, mrpPrice: 100, offerPercent: 20, inStock: true }]);
    expect(screen.getByText("20% OFF")).toBeInTheDocument();
    expect(screen.getByText(/₹80/)).toBeInTheDocument();
    expect(screen.getByText(/Save ₹20/)).toBeInTheDocument();
    expect(screen.getByText("In Stock")).toBeInTheDocument();
  });

  it("marks out-of-stock products as unavailable but keeps them selectable", () => {
    const onSelect = renderGrid([{ id: 2, name: "Ink", sellingPrice: 10, inStock: false }]);
    expect(screen.getByText("Out of Stock")).toBeInTheDocument();
    expect(screen.getByText("Unavailable")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Ink"));
    expect(onSelect).toHaveBeenCalled();
  });

  it("shows a 'No image' placeholder when a product has no image", () => {
    renderGrid([{ id: 3, name: "Tea", sellingPrice: 20, imageUrls: [] }]);
    expect(screen.getByText("No image")).toBeInTheDocument();
  });

  it("shows the product description when present", () => {
    renderGrid([{ id: 4, name: "Tea", sellingPrice: 20, description: "Fresh leaves" }]);
    expect(screen.getByText("Fresh leaves")).toBeInTheDocument();
  });

  it("filters by the search text from the shop context, case-insensitively", () => {
    renderGrid(
      [
        { id: 1, name: "Green Tea", sellingPrice: 20 },
        { id: 2, name: "Coffee", sellingPrice: 30 },
      ],
      "TEA"
    );
    expect(screen.getByText("Green Tea")).toBeInTheDocument();
    expect(screen.queryByText("Coffee")).toBeNull();
  });

  it("shows the empty message when search matches nothing", () => {
    renderGrid([{ id: 1, name: "Green Tea", sellingPrice: 20 }], "zzz");
    expect(screen.getByText(/No products found/)).toBeInTheDocument();
  });
});

describe("SkeletonCard", () => {
  it("renders a pulsing block with the default and custom height", () => {
    const { container, rerender } = render(<SkeletonCard />);
    expect(container.firstChild).toHaveClass("animate-pulse", "h-40");
    rerender(<SkeletonCard height="h-64" />);
    expect(container.firstChild).toHaveClass("h-64");
  });
});

