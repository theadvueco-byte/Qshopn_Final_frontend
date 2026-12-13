import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, within, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import toast from "react-hot-toast";
import "@/i18n";
import api from "@/lib/axios";
import { queryKeys } from "@/lib/queryKeys";
import ProductSection from "@/pages/inventary/ProductSection";
import ProductFormPage from "@/pages/inventary/ProductFormPage";
import ShopOfferCard from "@/components/inventory/ShopOfferCard";
import Togle from "@/components/inventory/Toggle";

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

// Radix Select needs pointer APIs the test browser lacks, so use a simple stand-in with the same props.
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

const products = [
  { id: 1, name: "Rice", sellingPrice: 100, stock: 20, categoryName: "Grocery", active: true, bestSeller: true, allowCod: true, allowUpi: false, deliveryCharge: 30, imageUrls: ["/rice.png"] },
  { id: 2, name: "Soap", sellingPrice: 50, stock: 0, categoryName: "Care", active: false, bestSeller: false, allowCod: false, allowUpi: true, deliveryCharge: 0, imageUrls: [] },
  { id: 3, name: "Oil", sellingPrice: 200, stock: 5, categoryName: "Grocery", active: true, bestSeller: false, allowCod: true, allowUpi: true, deliveryCharge: 40, imageUrls: [] },
];

function Probe() {
  const loc = useLocation();
  return (
    <div data-testid="location" data-state={JSON.stringify(loc.state ?? null)}>
      {loc.pathname}
    </div>
  );
}

let features = [];
function baseApi(extra = {}) {
  api.get.mockImplementation((url) => {
    if (url in extra) {
      const v = extra[url];
      return v instanceof Error ? Promise.reject(v) : Promise.resolve({ data: v });
    }
    if (url === "/api/subscription/features") return Promise.resolve({ data: { features } });
    return Promise.reject(new Error(`unmocked ${url}`));
  });
}

const newClient = () => new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
const location = () => screen.getByTestId("location");

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  features = [];
  global.URL.createObjectURL = vi.fn((f) => `blob:${f.name}`);
  global.URL.revokeObjectURL = vi.fn();
  window.confirm = vi.fn(() => true);
  window.alert = vi.fn();
});

/* ================================================================== */
describe("ProductSection", () => {
  function renderSection(list = products, client = newClient()) {
    baseApi({ "/owner/products": list });
    const utils = render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <ProductSection />
          <Probe />
        </MemoryRouter>
      </QueryClientProvider>
    );
    return { ...utils, client };
  }
  const table = () => within(screen.getByRole("table"));
  const names = () => table().queryAllByText(/^(Rice|Soap|Oil)$/).map((n) => n.textContent);

  it("loads and lists the products in the table", async () => {
    renderSection();
    expect(await table().findByText("Rice")).toBeInTheDocument();
    expect(names()).toEqual(["Rice", "Soap", "Oil"]);
    expect(api.get).toHaveBeenCalledWith("/owner/products");
  });

  it("shows a loading row, then an empty message when there are no products", async () => {
    renderSection([]);
    expect(table().getByText("Loading products...")).toBeInTheDocument();
    expect(await table().findByText("No products found")).toBeInTheDocument();
    expect(table().getByText("Try adjusting filters or add a new product")).toBeInTheDocument();
  });

  it("shows price, stock, category, status, payment tags and delivery charge per row", async () => {
    renderSection();
    await table().findByText("Rice");
    const rice = table().getByText("Rice").closest("tr");
    expect(rice).toHaveTextContent("₹100");
    expect(rice).toHaveTextContent("20 units");
    expect(rice).toHaveTextContent("Grocery");
    expect(rice).toHaveTextContent("Best Seller");
    expect(rice).toHaveTextContent("Active");
    expect(rice).toHaveTextContent("₹30");
    const cod = within(rice).getByText("COD");
    const upi = within(rice).getByText("UPI");
    expect(cod.className).toContain("bg-green-100");
    expect(upi.className).toContain("bg-gray-100");
  });

  it("marks inactive products, zero stock and missing delivery charge", async () => {
    renderSection();
    await table().findByText("Soap");
    const soap = table().getByText("Soap").closest("tr");
    expect(soap).toHaveTextContent("Inactive");
    expect(within(soap).getByText("0 units").className).toContain("bg-red-100");
    expect(soap).toHaveTextContent("—");
  });

  it("uses a placeholder picture when a product has no image", async () => {
    renderSection();
    await table().findByText("Soap");
    expect(table().getByText("Soap").closest("tr").querySelector("img")).toHaveAttribute("src", "/placeholder-image.jpg");
    expect(table().getByText("Rice").closest("tr").querySelector("img")).toHaveAttribute("src", "/rice.png");
  });

  it("filters by name after a short pause, ignoring case", async () => {
    renderSection();
    await table().findByText("Rice");
    fireEvent.change(screen.getByPlaceholderText("Search products..."), { target: { value: "oIl" } });
    expect(names()).toEqual(["Rice", "Soap", "Oil"]); // still debouncing
    await waitFor(() => expect(names()).toEqual(["Oil"]));
  });

  it("shows the empty message when the search matches nothing", async () => {
    renderSection();
    await table().findByText("Rice");
    fireEvent.change(screen.getByPlaceholderText("Search products..."), { target: { value: "zzz" } });
    expect(await table().findByText("No products found")).toBeInTheDocument();
  });

  it.each([
    ["name-asc", ["Oil", "Rice", "Soap"]],
    ["name-desc", ["Soap", "Rice", "Oil"]],
    ["price-asc", ["Soap", "Rice", "Oil"]],
    ["price-desc", ["Oil", "Rice", "Soap"]],
    ["stock-asc", ["Soap", "Oil", "Rice"]],
    ["stock-desc", ["Rice", "Oil", "Soap"]],
  ])("sorts by %s", async (option, expected) => {
    renderSection();
    await table().findByText("Rice");
    fireEvent.click(document.querySelector(`[data-option="${option}"]`));
    await waitFor(() => expect(names()).toEqual(expected));
  });

  it("Add Product opens the new product page", async () => {
    renderSection();
    await table().findByText("Rice");
    fireEvent.click(screen.getByRole("button", { name: "+ Add Product" }));
    expect(location().textContent).toBe("/dashboard/inventory/products/new");
  });

  it("Edit opens the edit page with the product", async () => {
    renderSection();
    await table().findByText("Rice");
    fireEvent.click(within(table().getByText("Rice").closest("tr")).getByText("Edit"));
    expect(location().textContent).toBe("/dashboard/inventory/products/1/edit");
    expect(JSON.parse(location().dataset.state).product.name).toBe("Rice");
  });

  it("asks for confirmation and deletes the product at once from the list", async () => {
    api.delete.mockImplementationOnce(() => {
      // after the delete the server's list no longer has Rice
      baseApi({ "/owner/products": products.slice(1) });
      return Promise.resolve({ data: {} });
    });
    renderSection();
    await table().findByText("Rice");
    fireEvent.click(within(table().getByText("Rice").closest("tr")).getByText("Delete"));
    expect(window.confirm).toHaveBeenCalledWith("Are you sure you want to delete this product?");
    await waitFor(() => expect(names()).toEqual(["Soap", "Oil"]));
    expect(api.delete).toHaveBeenCalledWith("/owner/products/1");
  });

  it("does nothing when the owner cancels the confirmation", async () => {
    window.confirm = vi.fn(() => false);
    renderSection();
    await table().findByText("Rice");
    fireEvent.click(within(table().getByText("Rice").closest("tr")).getByText("Delete"));
    expect(api.delete).not.toHaveBeenCalled();
    expect(names()).toContain("Rice");
  });

  it("puts the product back and shows an error when deleting fails", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.delete.mockRejectedValueOnce(new Error("500"));
    renderSection();
    await table().findByText("Rice");
    fireEvent.click(within(table().getByText("Rice").closest("tr")).getByText("Delete"));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Failed to delete product"));
    await waitFor(() => expect(names()).toContain("Rice"));
    err.mockRestore();
  });

  it("refreshes the stock report, plan usage and the public shop after a delete", async () => {
    localStorage.setItem("shopCode", "ABC123");
    api.delete.mockResolvedValueOnce({ data: {} });
    const { client } = renderSection();
    const spy = vi.spyOn(client, "invalidateQueries");
    await table().findByText("Rice");
    fireEvent.click(within(table().getByText("Rice").closest("tr")).getByText("Delete"));
    await waitFor(() => expect(spy).toHaveBeenCalled());
    const keys = spy.mock.calls.map((c) => JSON.stringify(c[0].queryKey));
    expect(keys).toEqual(expect.arrayContaining([
      JSON.stringify(queryKeys.owner.products),
      JSON.stringify(queryKeys.owner.stockReport),
      JSON.stringify(queryKeys.owner.subscription),
      JSON.stringify(queryKeys.publicShop.products("ABC123")),
    ]));
  });

  describe("mobile cards", () => {
    const cards = () => within(document.querySelector("div.md\\:hidden"));

    it("lists each product as a card with price, stock and payment tags", async () => {
      renderSection();
      await table().findByText("Rice");
      expect(cards().getByText("Rice")).toBeInTheDocument();
      expect(cards().getByText("₹100")).toBeInTheDocument();
      expect(cards().getByText("20 in stock")).toBeInTheDocument();
      expect(cards().getByText("BEST")).toBeInTheDocument();
    });

    it("shows 0 in red as '0 in stock'", async () => {
      renderSection();
      await table().findByText("Rice");
      expect(cards().getByText("0 in stock").className).toContain("bg-red-100");
    });

    // FIXED (was a known issue): a product with no delivery charge (0) prints a stray "0" in its mobile card.
    it("does not print a stray 0 for a free-delivery product", async () => {
      renderSection();
      await table().findByText("Rice");
      const soapCard = cards().getByText("Soap").closest("div.rounded-2xl");
      expect(soapCard.textContent).not.toMatch(/Care₹50.*in stock.*0Edit/);
      expect(soapCard.textContent).not.toContain("0Edit");
    });

    it("Edit and Delete work on a card", async () => {
      api.delete.mockResolvedValueOnce({ data: {} });
      renderSection();
      await table().findByText("Rice");
      const card = cards().getByText("Oil").closest("div.rounded-2xl");
      fireEvent.click(within(card).getByText("Delete"));
      await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/owner/products/3"));
    });
  });
});

/* ================================================================== */
describe("ProductFormPage", () => {
  const cats = [{ id: 1, name: "Grocery" }, { id: 2, name: "Care" }];
  const existing = {
    id: 7, name: "Rice", description: "Basmati", mrpPrice: 120, offerPercent: 10, sellingPrice: 100, deliveryCharge: 30, stock: 20,
    categoryId: 1, bestSeller: true, deliveryDetails: "2 days", highlights: "Long grain", warrantyInfo: "None", allowUpi: false, allowCod: true,
    imageUrls: ["/a.png", "/b.png"],
  };

  function renderForm({ path = "/dashboard/inventory/products/new", state, list = [existing], cache } = {}) {
    baseApi({ "/owner/categories": cats, "/owner/products": list });
    const client = newClient();
    if (cache) client.setQueryData(queryKeys.owner.products, cache);
    const utils = render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[{ pathname: path, state }]}>
          <Routes>
            <Route path="/dashboard/inventory/products/new" element={<><ProductFormPage /><Probe /></>} />
            <Route path="/dashboard/inventory/products/:productId/edit" element={<><ProductFormPage /><Probe /></>} />
            <Route path="*" element={<Probe />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );
    return { ...utils, client };
  }
  const input = (label) => screen.getByText(label, { selector: "label" }).nextElementSibling;
  const save = () => screen.getByRole("button", { name: /Save Product|Update Product|Saving|Updating/ });
  const fillRequired = async () => {
    fireEvent.change(input("Product Name"), { target: { value: "Tea" } });
    fireEvent.change(input("MRP (₹)"), { target: { value: "100" } });
    await waitFor(() => expect(document.querySelector('[data-option="1"]')).not.toBeNull());
    fireEvent.click(document.querySelector('[data-option="1"]'));
  };
  const formData = (call) => Object.fromEntries(Array.from(call.entries()));
  const png = (name) => new File(["x"], name, { type: "image/png" });
  const addImages = (...files) =>
    fireEvent.change(document.querySelector('input[type="file"][multiple]'), { target: { files } });

  describe("adding a product", () => {
    it("shows the add form with empty fields", async () => {
      renderForm();
      expect(await screen.findByRole("heading", { name: "Add Product" })).toBeInTheDocument();
      expect(input("Product Name")).toHaveValue("");
      expect(screen.getByRole("button", { name: "Save Product" })).toBeInTheDocument();
      expect(screen.getByText("Plan allows up to 1 images per product")).toBeInTheDocument();
    });

    it("lists the owner's categories", async () => {
      renderForm();
      await screen.findByRole("heading", { name: "Add Product" });
      await waitFor(() => expect(document.querySelector('[data-option="1"]')).not.toBeNull());
      expect(screen.getByText("Grocery")).toBeInTheDocument();
      expect(screen.getByText("Care")).toBeInTheDocument();
    });

    it("sends the details as form data and goes back to the inventory", async () => {
      features = ["PRODUCT_OFFERS"];
      api.post.mockResolvedValueOnce({ data: { id: 9, name: "Tea" } });
      renderForm();
      await screen.findByRole("heading", { name: "Add Product" });
      await waitFor(() => expect(document.querySelector('[data-option="1"]')).not.toBeNull());
      fireEvent.change(input("Product Name"), { target: { value: "Tea" } });
      fireEvent.change(screen.getByPlaceholderText(/\[Product Name\]/), { target: { value: "Green tea" } });
      fireEvent.change(input("MRP (₹)"), { target: { value: "50" } });
      await waitFor(() => expect(input("Offer %")).toBeInTheDocument());
      fireEvent.change(input("Offer %"), { target: { value: "10" } });
      fireEvent.change(input("Selling Price (optional)"), { target: { value: "45" } });
      fireEvent.change(input("Stock"), { target: { value: "8" } });
      fireEvent.change(input("Delivery Charge"), { target: { value: "20" } });
      fireEvent.click(document.querySelector('[data-option="2"]'));
      fireEvent.click(save());
      await waitFor(() => expect(api.post).toHaveBeenCalled());
      expect(api.post.mock.calls[0][0]).toBe("/owner/products");
      expect(formData(api.post.mock.calls[0][1])).toMatchObject({
        name: "Tea", description: "Green tea", mrpPrice: "50", offerPercent: "10", sellingPrice: "45",
        deliveryCharge: "20", stock: "8", categoryId: "2", bestSeller: "false",
      });
      await waitFor(() => expect(location().textContent).toBe("/dashboard/inventory"));
      expect(toast.success).toHaveBeenCalledWith("Product added successfully");
    });

    it("leaves out the offer percentage on a plan without product offers", async () => {
      api.post.mockResolvedValueOnce({ data: { id: 9 } });
      renderForm();
      await screen.findByRole("heading", { name: "Add Product" });
      expect(screen.getByText("Product offers available on Growth plan and above")).toBeInTheDocument();
      await fillRequired();
      fireEvent.click(save());
      await waitFor(() => expect(api.post).toHaveBeenCalled());
      expect(formData(api.post.mock.calls[0][1])).not.toHaveProperty("offerPercent");
    });

    it("shows the payment-options notice instead of toggles when adding", async () => {
      features = ["PAYMENT_MODE_PER_PRODUCT"];
      renderForm();
      await screen.findByRole("heading", { name: "Add Product" });
      expect(screen.getByText(/Per-product payment settings are not available while adding/)).toBeInTheDocument();
    });

    it("shows the saving state and disables Cancel while saving", async () => {
      api.post.mockReturnValueOnce(new Promise(() => {}));
      renderForm();
      await screen.findByRole("heading", { name: "Add Product" });
      await fillRequired();
      fireEvent.click(save());
      expect(await screen.findByRole("button", { name: /Saving/ })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    });

    it("shows the server's message when saving fails and stays on the form", async () => {
      const err = vi.spyOn(console, "error").mockImplementation(() => {});
      api.post.mockRejectedValueOnce({ response: { data: { message: "Product limit reached" } } });
      renderForm();
      await screen.findByRole("heading", { name: "Add Product" });
      await fillRequired();
      fireEvent.click(save());
      await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Product limit reached"));
      expect(location().textContent).toBe("/dashboard/inventory/products/new");
      err.mockRestore();
    });

    it("shows a generic message when the server gives none", async () => {
      const err = vi.spyOn(console, "error").mockImplementation(() => {});
      api.post.mockRejectedValueOnce(new Error("network"));
      renderForm();
      await screen.findByRole("heading", { name: "Add Product" });
      await fillRequired();
      fireEvent.click(save());
      await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Failed to save product. Please try again."));
      err.mockRestore();
    });

    // FIXED (was a known issue): the form has no validation, so an empty product is sent (category id becomes NaN).
    it("does not send an empty product", async () => {
      api.post.mockResolvedValueOnce({ data: { id: 9 } });
      renderForm();
      await screen.findByRole("heading", { name: "Add Product" });
      fireEvent.click(save());
      await act(async () => {});
      expect(api.post).not.toHaveBeenCalled();
    });

    it("does not accept a selling price above the MRP", async () => {
      api.post.mockResolvedValueOnce({ data: { id: 9 } });
      renderForm();
      await screen.findByRole("heading", { name: "Add Product" });
      fireEvent.change(input("Product Name"), { target: { value: "Tea" } });
      fireEvent.change(input("MRP (₹)"), { target: { value: "50" } });
      fireEvent.change(input("Selling Price (optional)"), { target: { value: "500" } });
      fireEvent.click(save());
      await act(async () => {});
      expect(api.post).not.toHaveBeenCalled();
    });

    it("Back arrow and Cancel return to the inventory", async () => {
      renderForm();
      await screen.findByRole("heading", { name: "Add Product" });
      fireEvent.click(screen.getByLabelText("Back to inventory"));
      expect(location().textContent).toBe("/dashboard/inventory");
    });
  });

  describe("images", () => {
    it("allows 1 image by default, 3 with MULTI_IMAGE_3 and 5 with MULTI_IMAGE_5", async () => {
      features = ["MULTI_IMAGE_3"];
      const { unmount } = renderForm();
      expect(await screen.findByText("Plan allows up to 3 images per product")).toBeInTheDocument();
      unmount();
      features = ["MULTI_IMAGE_3", "MULTI_IMAGE_5"];
      renderForm();
      expect(await screen.findByText("Plan allows up to 5 images per product")).toBeInTheDocument();
    });

    it("previews chosen images and sends them", async () => {
      features = ["MULTI_IMAGE_3"];
      api.post.mockResolvedValueOnce({ data: { id: 9 } });
      renderForm();
      await screen.findByText("Plan allows up to 3 images per product");
      addImages(png("one.png"), png("two.png"));
      await waitFor(() => expect(document.querySelectorAll('img[src^="blob:"]')).toHaveLength(2));
      await fillRequired();
      fireEvent.click(save());
      await waitFor(() => expect(api.post).toHaveBeenCalled());
      expect(api.post.mock.calls[0][1].getAll("images").map((f) => f.name)).toEqual(["one.png", "two.png"]);
    });

    it("tells the owner how many more images fit", async () => {
      features = ["MULTI_IMAGE_3"];
      renderForm();
      await screen.findByText("Plan allows up to 3 images per product");
      expect(screen.getByText("Add up to 3 more images")).toBeInTheDocument();
      addImages(png("one.png"));
      expect(await screen.findByText("Add up to 2 more images")).toBeInTheDocument();
    });

    it("refuses more images than the plan allows", async () => {
      features = ["MULTI_IMAGE_3"];
      renderForm();
      await screen.findByText("Plan allows up to 3 images per product");
      addImages(png("1.png"), png("2.png"), png("3.png"), png("4.png"));
      expect(toast.error).toHaveBeenCalledWith("You can add only 3 more images on your plan");
      expect(document.querySelectorAll('img[src^="blob:"]')).toHaveLength(0);
    });

    it("hides the upload box once the plan's limit is reached", async () => {
      renderForm();
      await screen.findByText("Plan allows up to 1 images per product");
      addImages(png("one.png"));
      await waitFor(() => expect(document.querySelector('input[type="file"][multiple]')).toBeNull());
    });

    it("removes a chosen image", async () => {
      features = ["MULTI_IMAGE_3"];
      renderForm();
      await screen.findByText("Plan allows up to 3 images per product");
      addImages(png("one.png"), png("two.png"));
      await waitFor(() => expect(document.querySelectorAll('img[src^="blob:"]')).toHaveLength(2));
      fireEvent.click(screen.getAllByText("Remove")[0]);
      await waitFor(() => expect(document.querySelectorAll('img[src^="blob:"]')).toHaveLength(1));
      expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:one.png");
    });

    // FIXED (was a known issue): adding a second batch revokes the previews of the first batch, which are still on screen.
    it("keeps earlier previews working when more images are added", async () => {
      features = ["MULTI_IMAGE_3"];
      renderForm();
      await screen.findByText("Plan allows up to 3 images per product");
      addImages(png("one.png"));
      await waitFor(() => expect(document.querySelectorAll('img[src^="blob:"]')).toHaveLength(1));
      addImages(png("two.png"));
      await waitFor(() => expect(document.querySelectorAll('img[src^="blob:"]')).toHaveLength(2));
      expect(URL.revokeObjectURL.mock.calls.some((c) => c[0] === "blob:one.png")).toBe(false);
    });
  });

  describe("editing a product", () => {
    it("fills the form from the product passed by the list", async () => {
      renderForm({ path: "/dashboard/inventory/products/7/edit", state: { product: existing } });
      expect(await screen.findByRole("heading", { name: "Edit Product" })).toBeInTheDocument();
      await waitFor(() => expect(input("Product Name")).toHaveValue("Rice"));
      expect(input("MRP (₹)")).toHaveValue(120);
      expect(input("Stock")).toHaveValue(20);
      expect(screen.getByRole("button", { name: "Update Product" })).toBeInTheDocument();
    });

    it("loads the product from the list when opened directly", async () => {
      renderForm({ path: "/dashboard/inventory/products/7/edit" });
      await waitFor(() => expect(input("Product Name")).toHaveValue("Rice"));
      expect(api.get).toHaveBeenCalledWith("/owner/products");
    });

    it("uses the product already in the cache without another request", async () => {
      renderForm({ path: "/dashboard/inventory/products/7/edit", cache: [existing] });
      await waitFor(() => expect(input("Product Name")).toHaveValue("Rice"));
      expect(api.get).not.toHaveBeenCalledWith("/owner/products");
    });

    it("shows a loading message while the product is fetched", async () => {
      baseApi({ "/owner/categories": cats });
      api.get.mockImplementation((url) => {
        if (url === "/owner/products") return new Promise(() => {});
        if (url === "/owner/categories") return Promise.resolve({ data: cats });
        if (url === "/api/subscription/features") return Promise.resolve({ data: { features: [] } });
        return Promise.reject(new Error(url));
      });
      render(
        <QueryClientProvider client={newClient()}>
          <MemoryRouter initialEntries={["/dashboard/inventory/products/7/edit"]}>
            <Routes>
              <Route path="/dashboard/inventory/products/:productId/edit" element={<ProductFormPage />} />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      );
      expect(await screen.findByText("Loading products...")).toBeInTheDocument();
    });

    it("updates the product with PUT and refreshes the list", async () => {
      api.put.mockResolvedValueOnce({ data: { ...existing, name: "Rice Premium" } });
      const { client } = renderForm({ path: "/dashboard/inventory/products/7/edit", state: { product: existing }, cache: [existing] });
      const setSpy = vi.spyOn(client, "setQueryData");
      await waitFor(() => expect(input("Product Name")).toHaveValue("Rice"));
      fireEvent.change(input("Product Name"), { target: { value: "Rice Premium" } });
      fireEvent.click(save());
      await waitFor(() => expect(api.put).toHaveBeenCalled());
      expect(api.put.mock.calls[0][0]).toBe("/owner/products/7");
      expect(formData(api.put.mock.calls[0][1]).name).toBe("Rice Premium");
      await waitFor(() => expect(location().textContent).toBe("/dashboard/inventory"));
      expect(toast.success).toHaveBeenCalledWith("Product updated successfully");
      const call = setSpy.mock.calls.find((c) => JSON.stringify(c[0]) === JSON.stringify(queryKeys.owner.products));
      expect(call[1]([existing])[0].name).toBe("Rice Premium");
    });

    it("shows the current pictures and lets the owner pick one to replace", async () => {
      renderForm({ path: "/dashboard/inventory/products/7/edit", state: { product: existing } });
      await waitFor(() => expect(input("Product Name")).toHaveValue("Rice"));
      const thumbs = document.querySelectorAll('img[src="/a.png"], img[src="/b.png"]');
      expect(thumbs).toHaveLength(2);
      fireEvent.click(thumbs[1].closest("button"));
      expect(screen.getByText("Selected")).toBeInTheDocument();
      expect(screen.getByText("Click below to replace selected image:")).toBeInTheDocument();
    });

    it("sends the replacement picture with its position", async () => {
      api.put.mockResolvedValueOnce({ data: existing });
      renderForm({ path: "/dashboard/inventory/products/7/edit", state: { product: existing } });
      await waitFor(() => expect(input("Product Name")).toHaveValue("Rice"));
      fireEvent.click(document.querySelector('img[src="/b.png"]').closest("button"));
      const replace = Array.from(document.querySelectorAll('input[type="file"]')).find((i) => !i.multiple);
      const file = png("new.png");
      fireEvent.change(replace, { target: { files: [file] } });
      fireEvent.click(save());
      await waitFor(() => expect(api.put).toHaveBeenCalled());
      const sent = api.put.mock.calls[0][1];
      expect(sent.get("replaceIndex")).toBe("1");
      expect(sent.get("image")).toBe(file);
    });

    it("shows payment toggles when editing on a plan with per-product payments", async () => {
      features = ["PAYMENT_MODE_PER_PRODUCT"];
      api.put.mockResolvedValueOnce({ data: existing });
      renderForm({ path: "/dashboard/inventory/products/7/edit", state: { product: existing } });
      await waitFor(() => expect(input("Product Name")).toHaveValue("Rice"));
      expect(await screen.findByText("Allow UPI Payments")).toBeInTheDocument();
      fireEvent.click(screen.getByText("Allow UPI Payments").previousElementSibling);
      fireEvent.click(save());
      await waitFor(() => expect(api.put).toHaveBeenCalled());
      const sent = formData(api.put.mock.calls[0][1]);
      expect(sent.allowUpi).toBe("true");
      expect(sent.allowCod).toBe("true");
    });

    it("counts the product's existing pictures against the plan limit", async () => {
      features = ["MULTI_IMAGE_3"];
      renderForm({ path: "/dashboard/inventory/products/7/edit", state: { product: existing } });
      await waitFor(() => expect(input("Product Name")).toHaveValue("Rice"));
      expect(await screen.findByText("Add up to 1 more images")).toBeInTheDocument();
    });
  });
});

/* ================================================================== */
describe("ShopOfferCard", () => {
  const renderOffer = (offer = { offerName: "New Year Sale", offerPercent: 15, active: true }) => {
    api.get.mockImplementation((url) => (url === "owner/shops/offer" ? Promise.resolve({ data: offer }) : Promise.reject(new Error(url))));
    return render(<ShopOfferCard />);
  };

  it("loads the offer and shows it in the form and the live preview", async () => {
    renderOffer();
    expect(await screen.findByDisplayValue("New Year Sale")).toBeInTheDocument();
    expect(screen.getByDisplayValue("15")).toBeInTheDocument();
    expect(screen.getByText("LIVE OFFER")).toBeInTheDocument();
    expect(screen.getByText("15% OFF")).toBeInTheDocument();
    expect(screen.getByRole("switch")).toBeChecked();
  });

  it("hides the live preview when the offer is off or has no name", async () => {
    renderOffer({ offerName: "Sale", offerPercent: 5, active: false });
    await screen.findByDisplayValue("Sale");
    expect(screen.queryByText("LIVE OFFER")).toBeNull();
  });

  it("starts empty when the offer cannot be loaded", async () => {
    api.get.mockRejectedValue(new Error("500"));
    render(<ShopOfferCard />);
    await act(async () => {});
    expect(screen.getByPlaceholderText("New Year Sale")).toHaveValue("");
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("saves the offer and shows the server's message", async () => {
    renderOffer({ offerName: "", offerPercent: "", active: false });
    api.put.mockResolvedValueOnce({ data: { message: "Offer saved" } });
    await act(async () => {});
    fireEvent.change(screen.getByPlaceholderText("New Year Sale"), { target: { value: "Diwali" } });
    fireEvent.change(screen.getByPlaceholderText("10"), { target: { value: "20" } });
    fireEvent.click(screen.getByRole("switch"));
    fireEvent.click(screen.getByRole("button", { name: "Save Offer" }));
    expect(await screen.findByText("Offer saved")).toBeInTheDocument();
    expect(api.put).toHaveBeenCalledWith("owner/shops/offer", { offerName: "Diwali", offerPercent: "20", active: true });
  });

  it("shows 'Saving...' and disables the button while saving", async () => {
    renderOffer();
    api.put.mockReturnValueOnce(new Promise(() => {}));
    await screen.findByDisplayValue("New Year Sale");
    fireEvent.click(screen.getByRole("button", { name: "Save Offer" }));
    expect(await screen.findByRole("button", { name: "Saving..." })).toBeDisabled();
  });

  it("alerts when saving fails", async () => {
    renderOffer();
    api.put.mockRejectedValueOnce(new Error("500"));
    await screen.findByDisplayValue("New Year Sale");
    fireEvent.click(screen.getByRole("button", { name: "Save Offer" }));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Failed to update offer"));
  });

  // FIXED (was a known issue): the discount percentage is not checked, so 150 or -5 can be saved.
  it("rejects a discount above 100 percent", async () => {
    renderOffer();
    api.put.mockResolvedValueOnce({ data: { message: "ok" } });
    await screen.findByDisplayValue("New Year Sale");
    fireEvent.change(screen.getByPlaceholderText("10"), { target: { value: "150" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Offer" }));
    await act(async () => {});
    expect(api.put).not.toHaveBeenCalled();
  });
});

/* ================================================================== */
describe("Togle", () => {
  it("shows its label and calls onChange with the opposite value", () => {
    const onChange = vi.fn();
    const { rerender } = render(<Togle label="Best seller" value={false} onChange={onChange} />);
    expect(screen.getByText("Best seller")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button"));
    expect(onChange).toHaveBeenCalledWith(true);
    rerender(<Togle label="Best seller" value onChange={onChange} />);
    fireEvent.click(screen.getByRole("button"));
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it("looks different when on and off", () => {
    const { rerender } = render(<Togle label="x" value={false} onChange={() => {}} />);
    expect(screen.getByRole("button").className).toContain("bg-gray-300");
    rerender(<Togle label="x" value onChange={() => {}} />);
    expect(screen.getByRole("button").className).toContain("bg-primary");
  });
});

