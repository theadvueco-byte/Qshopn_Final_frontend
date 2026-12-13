import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import toast from "react-hot-toast";
import "@/i18n";
import api from "@/lib/axios";
import CategorySection from "@/pages/inventary/CategorySection";
import InventoryPage from "@/pages/inventary/InventoryPage";

vi.mock("@/lib/axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    defaults: { withCredentials: true },
    interceptors: { request: { handlers: [] }, response: { handlers: [] } },
  },
}));

vi.mock("react-hot-toast", () => {
  const toast = vi.fn();
  toast.success = vi.fn();
  toast.error = vi.fn();
  toast.loading = vi.fn();
  return { default: toast, toast };
});

vi.mock("recharts", () => {
  const Box = (testid) => ({ data, children }) => (
    <div data-testid={testid} data-points={JSON.stringify(data ?? null)}>{children}</div>
  );
  const Nothing = () => null;
  return {
    ResponsiveContainer: ({ children }) => <div>{children}</div>,
    LineChart: Box("line-chart"),
    BarChart: Box("bar-chart"),
    Line: Nothing,
    Bar: Nothing,
    XAxis: Nothing,
    YAxis: Nothing,
    Tooltip: Nothing,
    CartesianGrid: Nothing,
  };
});

// Products and offers have their own modules; stand-ins keep this file about categories and the page frame.
vi.mock("@/pages/inventary/ProductSection", () => ({ default: () => <div data-testid="product-section" /> }));
vi.mock("@/components/inventory/ShopOfferCard", () => ({ default: () => <div data-testid="offer-card" /> }));
vi.mock("@/pages/ai/HelpAssistant", () => ({ default: () => <div data-testid="help-assistant" /> }));

const cats = [
  { id: 1, name: "Grocery" },
  { id: 2, name: "Care" },
];

function setupCategories({ list = cats, listFails = false } = {}) {
  api.get.mockImplementation((url) => {
    if (url === "/owner/categories") return listFails ? Promise.reject(new Error("500")) : Promise.resolve({ data: list });
    return Promise.reject(new Error(`unmocked ${url}`));
  });
}

const renderCats = () => render(<CategorySection />);
const modal = () => document.querySelector("div.fixed.inset-0");
const nameInput = () => screen.getByPlaceholderText("Category name (e.g. Grocery)");
// the delete buttons have no title (see the known issue below), so find them by their bin icon
const deleteButtons = () => Array.from(document.querySelectorAll("button")).filter((b) => b.querySelector("svg.lucide-trash-2"));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

/* ================================================================== */
describe("CategorySection - list", () => {
  it("loads and shows the categories", async () => {
    setupCategories();
    renderCats();
    expect(await screen.findByText("Grocery")).toBeInTheDocument();
    expect(screen.getByText("Care")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/owner/categories");
    expect(screen.getByRole("heading", { name: "Categories" })).toBeInTheDocument();
  });

  it("shows an empty state with a Create your first category button", async () => {
    setupCategories({ list: [] });
    renderCats();
    expect(await screen.findByText("No categories created yet")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Create your first category" }));
    expect(screen.getByText("Add New Category")).toBeInTheDocument();
  });

  it("shows the empty state when loading fails", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    setupCategories({ listFails: true });
    renderCats();
    expect(await screen.findByText("No categories created yet")).toBeInTheDocument();
    await waitFor(() => expect(err).toHaveBeenCalled());
    err.mockRestore();
  });
});

/* ------------------------------------------------------------------ */
describe("CategorySection - adding", () => {
  it("opens an empty Add New Category dialog", async () => {
    setupCategories();
    renderCats();
    await screen.findByText("Grocery");
    fireEvent.click(screen.getByRole("button", { name: "+ Add Category" }));
    expect(screen.getByText("Add New Category")).toBeInTheDocument();
    expect(screen.getByText("Categories help organize your products")).toBeInTheDocument();
    expect(nameInput()).toHaveValue("");
  });

  it("creates a category and adds it to the list", async () => {
    setupCategories();
    api.post.mockResolvedValueOnce({ data: { id: 3, name: "Dairy" } });
    renderCats();
    await screen.findByText("Grocery");
    fireEvent.click(screen.getByRole("button", { name: "+ Add Category" }));
    fireEvent.change(nameInput(), { target: { value: "Dairy" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Category" }));
    expect(await screen.findByText("Dairy")).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith("/owner/categories", { name: "Dairy" });
    expect(toast.success).toHaveBeenCalledWith("Category created successfully");
    expect(modal()).toBeNull();
  });

  it("does nothing for an empty or whitespace-only name", async () => {
    setupCategories();
    renderCats();
    await screen.findByText("Grocery");
    fireEvent.click(screen.getByRole("button", { name: "+ Add Category" }));
    fireEvent.change(nameInput(), { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Save Category" }));
    expect(api.post).not.toHaveBeenCalled();
    expect(modal()).not.toBeNull();
  });

  it("can be submitted with the Enter key", async () => {
    setupCategories();
    api.post.mockResolvedValueOnce({ data: { id: 3, name: "Dairy" } });
    renderCats();
    await screen.findByText("Grocery");
    fireEvent.click(screen.getByRole("button", { name: "+ Add Category" }));
    fireEvent.change(nameInput(), { target: { value: "Dairy" } });
    fireEvent.submit(nameInput().closest("form"));
    await screen.findByText("Dairy");
  });

  it("shows 'Saving...' and disables the button while saving", async () => {
    setupCategories();
    api.post.mockReturnValueOnce(new Promise(() => {}));
    renderCats();
    await screen.findByText("Grocery");
    fireEvent.click(screen.getByRole("button", { name: "+ Add Category" }));
    fireEvent.change(nameInput(), { target: { value: "Dairy" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Category" }));
    const btn = await screen.findByRole("button", { name: "Saving..." });
    expect(btn).toBeDisabled();
  });

  it("keeps the dialog and shows an error when saving fails", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    setupCategories();
    api.post.mockRejectedValueOnce(new Error("409"));
    renderCats();
    await screen.findByText("Grocery");
    fireEvent.click(screen.getByRole("button", { name: "+ Add Category" }));
    fireEvent.change(nameInput(), { target: { value: "Dairy" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Category" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Failed to save category"));
    expect(modal()).not.toBeNull();
    expect(nameInput()).toHaveValue("Dairy");
    err.mockRestore();
  });

  it("Cancel closes the dialog without saving", async () => {
    setupCategories();
    renderCats();
    await screen.findByText("Grocery");
    fireEvent.click(screen.getByRole("button", { name: "+ Add Category" }));
    fireEvent.change(nameInput(), { target: { value: "Dairy" } });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(modal()).toBeNull();
    expect(api.post).not.toHaveBeenCalled();
  });

  // FIXED (was a known issue): the name is sent exactly as typed, including leading and trailing spaces.
  it("sends the category name without surrounding spaces", async () => {
    setupCategories();
    api.post.mockResolvedValueOnce({ data: { id: 3, name: "Dairy" } });
    renderCats();
    await screen.findByText("Grocery");
    fireEvent.click(screen.getByRole("button", { name: "+ Add Category" }));
    fireEvent.change(nameInput(), { target: { value: "  Dairy " } });
    fireEvent.click(screen.getByRole("button", { name: "Save Category" }));
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    expect(api.post).toHaveBeenCalledWith("/owner/categories", { name: "Dairy" });
  });

  // FIXED (was a known issue): nothing stops the owner adding a category with a name that already exists.
  it("refuses a duplicate category name", async () => {
    setupCategories();
    api.post.mockResolvedValueOnce({ data: { id: 9, name: "Grocery" } });
    renderCats();
    await screen.findByText("Grocery");
    fireEvent.click(screen.getByRole("button", { name: "+ Add Category" }));
    fireEvent.change(nameInput(), { target: { value: "Grocery" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Category" }));
    await new Promise((r) => setTimeout(r, 50));
    expect(api.post).not.toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ */
describe("CategorySection - editing", () => {
  it("opens the dialog filled with the category's name", async () => {
    setupCategories();
    renderCats();
    await screen.findByText("Grocery");
    fireEvent.click(screen.getAllByTitle("Edit Category")[0]);
    expect(screen.getByRole("heading", { name: "Edit Category" })).toBeInTheDocument();
    expect(nameInput()).toHaveValue("Grocery");
  });

  it("saves the new name and replaces it in the list", async () => {
    setupCategories();
    api.put.mockResolvedValueOnce({ data: { id: 1, name: "Groceries" } });
    renderCats();
    await screen.findByText("Grocery");
    fireEvent.click(screen.getAllByTitle("Edit Category")[0]);
    fireEvent.change(nameInput(), { target: { value: "Groceries" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Category" }));
    expect(await screen.findByText("Groceries")).toBeInTheDocument();
    expect(screen.queryByText("Grocery")).toBeNull();
    expect(api.put).toHaveBeenCalledWith("/owner/categories/1", { name: "Groceries" });
    expect(toast.success).toHaveBeenCalledWith("Category updated successfully");
    expect(screen.getByText("Care")).toBeInTheDocument();
  });

  it("shows an error when the update fails and keeps the old name", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    setupCategories();
    api.put.mockRejectedValueOnce(new Error("500"));
    renderCats();
    await screen.findByText("Grocery");
    fireEvent.click(screen.getAllByTitle("Edit Category")[0]);
    fireEvent.change(nameInput(), { target: { value: "Groceries" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Category" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Failed to save category"));
    expect(screen.getByText("Grocery")).toBeInTheDocument();
    err.mockRestore();
  });

  it("opening Add after cancelling an edit starts empty", async () => {
    setupCategories();
    renderCats();
    await screen.findByText("Grocery");
    fireEvent.click(screen.getAllByTitle("Edit Category")[0]);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.click(screen.getByRole("button", { name: "+ Add Category" }));
    expect(screen.getByText("Add New Category")).toBeInTheDocument();
    expect(nameInput()).toHaveValue("");
  });
});

/* ------------------------------------------------------------------ */
describe("CategorySection - deleting", () => {
  // The owner is asked "Delete this category?" first: these tests answer yes
  beforeEach(() => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it("deletes a category and removes it from the list", async () => {
    setupCategories();
    api.delete.mockResolvedValueOnce({ data: {} });
    renderCats();
    await screen.findByText("Grocery");
    fireEvent.click(deleteButtons()[0]);
    await waitFor(() => expect(screen.queryByText("Grocery")).toBeNull());
    expect(api.delete).toHaveBeenCalledWith("/owner/categories/1");
    expect(toast.success).toHaveBeenCalledWith("Category deleted successfully");
    expect(screen.getByText("Care")).toBeInTheDocument();
  });

  it("keeps the category and shows an error when deleting fails", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    setupCategories();
    api.delete.mockRejectedValueOnce(new Error("409"));
    renderCats();
    await screen.findByText("Grocery");
    fireEvent.click(deleteButtons()[0]);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Failed to delete category"));
    expect(screen.getByText("Grocery")).toBeInTheDocument();
    err.mockRestore();
  });

  // FIXED (was a known issue): the delete button asks for a text key (deleteCategory) that does not exist, so it has no tooltip or name.
  it("gives the delete button a tooltip", async () => {
    setupCategories();
    renderCats();
    await screen.findByText("Grocery");
    expect(screen.getAllByTitle(/Delete/i).length).toBeGreaterThan(0);
  });

  // FIXED (was a known issue): a category is deleted at once with no "are you sure?" step.
  it("asks for confirmation before deleting and does nothing when the owner says no", async () => {
    const ask = vi.spyOn(window, "confirm").mockReturnValue(false);
    setupCategories();
    api.delete.mockResolvedValueOnce({ data: {} });
    renderCats();
    await screen.findByText("Grocery");
    fireEvent.click(deleteButtons()[0]);
    await new Promise((r) => setTimeout(r, 50));
    expect(ask).toHaveBeenCalledWith("Delete this category?");
    expect(api.delete).not.toHaveBeenCalled();
    expect(screen.getByText("Grocery")).toBeInTheDocument();
  });
});

/* ================================================================== */
describe("InventoryPage", () => {
  const mmdd = (offset = 0) => {
    const d = new Date();
    d.setDate(d.getDate() - offset);
    return d.toISOString().slice(0, 10);
  };

  let d;
  function setupPage(over = {}) {
    d = {
      subscription: { products: { used: 60, limit: 100 }, categories: { used: 9, limit: 10 } },
      stock: { lowStockCount: 4, outOfStockCount: 2 },
      stockTrend: [],
      salesStock: [],
      categoryStock: [{ categoryName: "Grocery", totalStock: "12" }],
      features: ["CATEGORY_STOCK_GRAPH", "SALES_STOCK_GRAPH_WEEK", "SALES_STOCK_GRAPH_MONTH", "SHOP_OFFER_CARD"],
      ...over,
    };
    api.get.mockImplementation((url) => {
      const ok = (data) => Promise.resolve({ data });
      if (url === "/api/owner/owner/dashboard/subscription") return ok(d.subscription);
      if (url === "/api/owner/stock-report") return ok(d.stock);
      if (url.startsWith("/api/owner/analytics/stock-trend")) return ok(d.stockTrend);
      if (url.startsWith("/api/owner/analytics/sales-stock")) return ok(d.salesStock);
      if (url === "/api/owner/analytics/category-stock") return ok(d.categoryStock);
      if (url === "/api/subscription/features") return ok({ features: d.features });
      if (url === "/owner/categories") return ok(cats);
      return Promise.reject(new Error(`unmocked ${url}`));
    });
  }

  const renderPage = () =>
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
        <MemoryRouter>
          <InventoryPage />
        </MemoryRouter>
      </QueryClientProvider>
    );
  const loaded = () => screen.findByText("Low Stock Items");
  const kpi = (label) => screen.getByText(label, { selector: "p.text-sm" }).closest("div.rounded-3xl");

  it("shows a loader until everything has loaded", async () => {
    setupPage();
    api.get.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByText("Loading products...")).toBeInTheDocument();
  });

  it("shows the products and categories used against the plan limits", async () => {
    setupPage();
    renderPage();
    await loaded();
    expect(kpi("Products")).toHaveTextContent("60 / 100");
    expect(kpi("Products")).toHaveTextContent("60 of 100 used (60%)");
    expect(kpi("Categories")).toHaveTextContent("9 / 10");
  });

  it("turns the usage bar red at 80% or more", async () => {
    setupPage();
    renderPage();
    await loaded();
    expect(kpi("Categories").querySelector(".h-2.rounded-full.transition-all").className).toContain("bg-red-500");
    expect(kpi("Products").querySelector(".h-2.rounded-full.transition-all").className).toContain("bg-primary");
  });

  it("shows '1000+' for very large limits but still measures against the real limit", async () => {
    setupPage({ subscription: { products: { used: 500, limit: 2000 }, categories: { used: 1, limit: 10 } } });
    renderPage();
    await loaded();
    expect(kpi("Products")).toHaveTextContent("500 / 1000+");
    expect(kpi("Products")).toHaveTextContent("(25%)");
  });

  it("explains that values are hidden on lower plans when usage is zero", async () => {
    setupPage({ subscription: { products: { used: 0, limit: 10 }, categories: { used: 0, limit: 5 } } });
    renderPage();
    await loaded();
    expect(screen.getAllByText(/Values are visible only on Growth and Business plans/)).toHaveLength(2);
  });

  // FIXED (was a known issue): with no plan information the limit is 0, and React prints the 0 three more times in the card.
  it("shows a clean zero when no plan information is returned", async () => {
    setupPage({ subscription: null });
    renderPage();
    await loaded();
    expect(kpi("Products").querySelector("p.text-2xl").textContent.trim()).toBe("0");
    expect(kpi("Products").textContent).toBe("Products0");
  });

  it("shows the low stock and out of stock counts", async () => {
    setupPage();
    renderPage();
    await loaded();
    expect(screen.getByText("Low Stock Items").nextElementSibling).toHaveTextContent("4");
    expect(screen.getByText("Out of Stock Items").nextElementSibling).toHaveTextContent("2");
  });

  it("shows zero counts when there is no stock report", async () => {
    setupPage({ stock: null });
    renderPage();
    await loaded();
    expect(screen.getByText("Low Stock Items").nextElementSibling).toHaveTextContent("0");
  });

  it("draws the category stock bars when the plan includes them", async () => {
    setupPage();
    renderPage();
    await loaded();
    const bar = screen.getByTestId("bar-chart");
    expect(JSON.parse(bar.dataset.points)).toEqual([
      { name: "", value: 0 },
      { name: "Grocery", value: 12 },
      { name: " ", value: 0 },
    ]);
  });

  it("uses the data as it is when there are two or more categories", async () => {
    setupPage({ categoryStock: [{ categoryName: "A", totalStock: 1 }, { categoryName: "B", totalStock: "x" }] });
    renderPage();
    await loaded();
    expect(JSON.parse(screen.getByTestId("bar-chart").dataset.points)).toEqual([
      { name: "A", value: 1 },
      { name: "B", value: 0 },
    ]);
  });

  it("shows an empty bar chart when there are no categories with stock", async () => {
    setupPage({ categoryStock: [] });
    renderPage();
    await loaded();
    expect(JSON.parse(screen.getByTestId("bar-chart").dataset.points)).toEqual([]);
  });

  it("locks the category chart without the feature", async () => {
    setupPage({ features: ["SALES_STOCK_GRAPH_WEEK"] });
    renderPage();
    await loaded();
    expect(screen.queryByTestId("bar-chart")).toBeNull();
    expect(screen.getByText("Category Stock", { selector: "h4" })).toBeInTheDocument();
  });

  // FIXED (was a known issue): the page passes the upgrade text as `description`, but the locked card reads `message`,
  // so every locked chart shows the generic "Upgrade to unlock this feature".
  it("shows each locked chart's own upgrade message", async () => {
    setupPage({ features: [] });
    renderPage();
    await loaded();
    expect(screen.getByText("Upgrade to Retail plan to unlock category-wise inventory insights.")).toBeInTheDocument();
  });

  it("draws the sales vs stock line for the last 7 days with API values merged in", async () => {
    setupPage({ salesStock: [{ date: mmdd(0), stock: "30", sales: 5 }] });
    renderPage();
    await loaded();
    const pts = JSON.parse(screen.getByTestId("line-chart").dataset.points);
    expect(pts).toHaveLength(7);
    expect(pts[6]).toMatchObject({ day: mmdd(0).slice(5), stock: 30, sales: 5 });
    expect(pts[0]).toMatchObject({ stock: 0, sales: 0 });
  });

  it("ignores API rows outside the shown days", async () => {
    setupPage({ salesStock: [{ date: mmdd(20), stock: 9, sales: 9 }] });
    renderPage();
    await loaded();
    const pts = JSON.parse(screen.getByTestId("line-chart").dataset.points);
    expect(pts.every((p) => p.stock === 0 && p.sales === 0)).toBe(true);
  });

  it("switches to the month range with 30 days", async () => {
    setupPage();
    renderPage();
    await loaded();
    fireEvent.click(screen.getByRole("button", { name: /Month/ }));
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/owner/analytics/sales-stock?range=month"));
    await waitFor(() => expect(JSON.parse(screen.getByTestId("line-chart").dataset.points)).toHaveLength(30));
  });

  it("locks the month button when only the weekly feature is on", async () => {
    setupPage({ features: ["SALES_STOCK_GRAPH_WEEK"] });
    renderPage();
    await loaded();
    const month = screen.getByRole("button", { name: /Month/ });
    expect(month).toBeDisabled();
    expect(month).toHaveTextContent("🔒");
    expect(screen.getByRole("button", { name: /Week/ })).toBeEnabled();
  });

  it("locks the whole sales vs stock chart without the weekly feature", async () => {
    setupPage({ features: ["CATEGORY_STOCK_GRAPH"] });
    renderPage();
    await loaded();
    expect(screen.queryByTestId("line-chart")).toBeNull();
    expect(screen.getByText("Sales vs Stock", { selector: "h4" })).toBeInTheDocument();
  });

  it("shows the categories section, product section and help assistant", async () => {
    setupPage();
    renderPage();
    await loaded();
    expect(await screen.findByText("Grocery", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByTestId("product-section")).toBeInTheDocument();
    expect(screen.getByTestId("help-assistant")).toBeInTheDocument();
    expect(screen.getByText(/All Rights Reserved by/)).toBeInTheDocument();
  });

  it("shows the shop offer card with the feature and a lock without it", async () => {
    setupPage();
    const { unmount } = renderPage();
    await loaded();
    expect(screen.getByTestId("offer-card")).toBeInTheDocument();
    unmount();
    setupPage({ features: [] });
    renderPage();
    await loaded();
    expect(screen.queryByTestId("offer-card")).toBeNull();
    expect(screen.getByText("Shop Offer Card", { selector: "h4" })).toBeInTheDocument();
  });
});

