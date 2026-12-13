import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import toast from "react-hot-toast";
import api from "@/lib/axios";
import CartPage from "@/pages/publicpage/CartPage";
import CartPanel from "@/components/publicshop/CardPanel";

vi.mock("@/lib/axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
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

const shop = { publicCode: "ABC123", shopName: "My Cool Shop", active: true };

// Rice: MRP 120, price 100 -> 17% off, saves 20 each.  Soap: price 50, no MRP -> default 10% (display MRP 56, saves 6).
const rice = { id: 1, name: "Rice", sellingPrice: 100, mrpPrice: 120, categoryId: 1, allowCod: true, allowUpi: true, deliveryCharge: 30, imageUrls: ["/rice.png"] };
const soap = { id: 2, name: "Soap", sellingPrice: 50, categoryId: 2, allowCod: true, allowUpi: false, deliveryCharge: 40, imageUrls: [] };
const catalog = [
  rice,
  soap,
  { id: 3, name: "Dal", sellingPrice: 60, categoryId: 1, imageUrls: [] },
  { id: 4, name: "Tea", sellingPrice: 30, categoryId: 2, imageUrls: [] },
  { id: 5, name: "Salt", sellingPrice: 10, categoryId: 1, inStock: false, imageUrls: [] },
  { id: 6, name: "Ghee", sellingPrice: 500, categoryId: 3, imageUrls: [] },
  { id: 7, name: "Sugar", sellingPrice: 45, categoryId: 1, imageUrls: [] },
  { id: 8, name: "Flour", sellingPrice: 40, categoryId: 3, imageUrls: [] },
];

function setupApi(products = catalog) {
  api.get.mockImplementation((url) => {
    if (url === "/api/public/ABC123") return Promise.resolve({ data: shop });
    if (url.endsWith("/features")) return Promise.resolve({ data: { features: [] } });
    if (url.endsWith("/offer")) return Promise.resolve({ data: { active: false } });
    if (url.endsWith("/qr")) return Promise.resolve({ data: new Blob(["x"]) });
    if (url.endsWith("/products")) return Promise.resolve({ data: products });
    return Promise.reject(new Error(`unmocked ${url}`));
  });
}

function Probe() {
  const loc = useLocation();
  return (
    <div data-testid="location" data-search={loc.search} data-state={JSON.stringify(loc.state ?? null)}>
      {loc.pathname}
    </div>
  );
}

const savedCart = () => JSON.parse(localStorage.getItem("cart_ABC123") || "[]");

function renderCart(items) {
  if (items) localStorage.setItem("cart_ABC123", JSON.stringify(items));
  sessionStorage.setItem("activeShopCode", "ABC123");
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <MemoryRouter initialEntries={["/ABC123/cart"]}>
        <Routes>
          <Route path="/:shopCode/cart" element={<><CartPage /><Probe /></>} />
          <Route path="*" element={<Probe />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const location = () => screen.getByTestId("location");
const row = (label) => screen.getByText(label).parentElement;
const cartLoaded = () => screen.findByRole("heading", { name: "My Cart" });

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  global.URL.createObjectURL = vi.fn(() => "blob:qr");
  setupApi();
});

/* ------------------------------------------------------------------ */
describe("CartPage - empty cart", () => {
  it("shows an empty message and a Browse Products button that returns to the shop", async () => {
    renderCart();
    expect(await screen.findByText("Your cart is empty")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Browse Products"));
    expect(location().textContent).toBe("/ABC123");
  });

  it("does not show the order summary", async () => {
    renderCart();
    await screen.findByText("Your cart is empty");
    expect(screen.queryByText("Order Summary")).toBeNull();
  });

  it("treats a corrupted saved cart as empty", async () => {
    localStorage.setItem("cart_ABC123", "{oops");
    renderCart();
    expect(await screen.findByText("Your cart is empty")).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("CartPage - items and totals", () => {
  it("shows the page heading, steps and a Continue Shopping link", async () => {
    renderCart([{ ...rice, quantity: 1 }]);
    await cartLoaded();
    expect(screen.getByText("1. Cart")).toBeInTheDocument();
    expect(screen.getByText("2. Checkout")).toBeInTheDocument();
    expect(screen.getByText("3. Confirmation")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Continue Shopping"));
    expect(location().textContent).toBe("/ABC123");
  });

  it("shows item name, line price, M.R.P, offer, unit price and savings", async () => {
    renderCart([{ ...rice, quantity: 2 }]);
    await cartLoaded();
    expect(screen.getByText("Rice")).toBeInTheDocument();
    expect(screen.getByText("₹200", { selector: "span.text-base" })).toBeInTheDocument();
    expect(screen.getByText("₹240")).toBeInTheDocument();
    expect(screen.getByText("17% OFF")).toBeInTheDocument();
    expect(screen.getByText("₹100 each")).toBeInTheDocument();
    expect(screen.getByText(/You save ₹40/)).toBeInTheDocument();
  });

  it("counts units, not rows, in the heading and summary", async () => {
    renderCart([{ ...rice, quantity: 3 }, { ...soap, quantity: 2 }]);
    await cartLoaded();
    expect(screen.getByRole("heading", { name: "Shopping Cart (5 items)" })).toBeInTheDocument();
  });

  it("uses singular 'item' for one unit", async () => {
    renderCart([{ ...rice, quantity: 1 }]);
    await cartLoaded();
    expect(screen.getByRole("heading", { name: "Shopping Cart (1 item)" })).toBeInTheDocument();
  });

  it("treats a missing quantity as 1", async () => {
    renderCart([{ ...rice }]);
    await cartLoaded();
    expect(row("Subtotal")).toHaveTextContent("₹100");
  });

  it("order summary adds subtotal, discount and delivery", async () => {
    renderCart([{ ...rice, quantity: 1 }]);
    await cartLoaded();
    expect(row("Subtotal")).toHaveTextContent("₹100");
    expect(row("Discount")).toHaveTextContent("-₹20");
    expect(row("Delivery")).toHaveTextContent("₹30");
    expect(row("Estimated Total")).toHaveTextContent("₹130");
    expect(screen.getByRole("button", { name: /Proceed to Checkout • ₹130/ })).toBeInTheDocument();
  });

  it("charges the highest delivery charge among the items", async () => {
    renderCart([{ ...rice, quantity: 1 }, { ...soap, quantity: 1 }]);
    await cartLoaded();
    expect(row("Delivery")).toHaveTextContent("₹40");
    expect(row("Estimated Total")).toHaveTextContent("₹190");
    expect(row("Discount")).toHaveTextContent("-₹26");
  });

  it("makes delivery FREE when the subtotal reaches 500", async () => {
    renderCart([{ ...rice, quantity: 5 }]);
    await cartLoaded();
    expect(row("Delivery")).toHaveTextContent("FREE");
    expect(row("Estimated Total")).toHaveTextContent("₹500");
  });

  it("still charges delivery just below 500", async () => {
    renderCart([{ ...rice, quantity: 4 }, { ...soap, quantity: 1 }].map((i) => ({ ...i, sellingPrice: i.sellingPrice })));
    await cartLoaded();
    // 400 + 50 = 450 -> below 500
    expect(row("Delivery")).toHaveTextContent("₹40");
  });

  it("hides the discount row when nothing is discounted", async () => {
    renderCart([{ id: 9, name: "Bare", sellingPrice: 0, quantity: 1, allowCod: true, deliveryCharge: 0 }]);
    await cartLoaded();
    expect(screen.queryByText("Discount")).toBeNull();
  });

  it("formats big amounts with Indian grouping", async () => {
    renderCart([{ ...rice, sellingPrice: 125000, mrpPrice: 150000, quantity: 1 }]);
    await cartLoaded();
    expect(row("Subtotal")).toHaveTextContent("₹1,25,000");
  });

  it("shows COD and UPI tags for each item", async () => {
    renderCart([{ ...rice, quantity: 1 }, { ...soap, quantity: 1 }]);
    await cartLoaded();
    const items = screen.getByRole("heading", { name: /Shopping Cart/ }).closest("section");
    expect(within(items).getAllByText("COD")).toHaveLength(2);
    expect(within(items).getAllByText("UPI")).toHaveLength(1);
  });

  it("opens the product page when an item name is clicked", async () => {
    renderCart([{ ...rice, quantity: 1 }]);
    await cartLoaded();
    fireEvent.click(screen.getByRole("button", { name: "Rice" }));
    expect(location().textContent).toBe("/ABC123/product/1");
    expect(JSON.parse(location().dataset.state).shopCode).toBe("ABC123");
  });

  it("shows the shop name as seller once the shop is known, with fallbacks before", async () => {
    renderCart([{ ...rice, quantity: 1 }]);
    await cartLoaded();
    expect(screen.getByText("Ships from")).toBeInTheDocument();
    await waitFor(() => expect(row("Sold by")).toHaveTextContent(/My Cool Shop|Verified Seller/));
  });
});

/* ------------------------------------------------------------------ */
describe("CartPage - changing the cart", () => {
  it("increase and decrease change the quantity and totals", async () => {
    renderCart([{ ...rice, quantity: 1 }]);
    await cartLoaded();
    fireEvent.click(screen.getByLabelText("Increase quantity"));
    expect(row("Subtotal")).toHaveTextContent("₹200");
    fireEvent.click(screen.getByLabelText("Decrease quantity"));
    expect(row("Subtotal")).toHaveTextContent("₹100");
  });

  it("decreasing the last unit removes the item", async () => {
    renderCart([{ ...rice, quantity: 1 }]);
    await cartLoaded();
    fireEvent.click(screen.getByLabelText("Decrease quantity"));
    expect(await screen.findByText("Your cart is empty")).toBeInTheDocument();
    expect(savedCart()).toEqual([]);
  });

  it("the remove button deletes only that item", async () => {
    renderCart([{ ...rice, quantity: 1 }, { ...soap, quantity: 1 }]);
    await cartLoaded();
    fireEvent.click(screen.getByLabelText("Remove Rice"));
    expect(screen.queryByLabelText("Remove Rice")).toBeNull();
    expect(screen.getByLabelText("Remove Soap")).toBeInTheDocument();
    expect(savedCart().map((i) => i.id)).toEqual([2]);
  });

  it("Clear cart empties everything", async () => {
    renderCart([{ ...rice, quantity: 1 }, { ...soap, quantity: 1 }]);
    await cartLoaded();
    fireEvent.click(screen.getByText("Clear cart"));
    expect(await screen.findByText("Your cart is empty")).toBeInTheDocument();
    expect(savedCart()).toEqual([]);
  });

  it("saves every change to localStorage under the shop code", async () => {
    renderCart([{ ...rice, quantity: 1 }]);
    await cartLoaded();
    fireEvent.click(screen.getByLabelText("Increase quantity"));
    expect(savedCart()[0].quantity).toBe(2);
  });

  // FIXED (was a known issue): the product page saves "quantity 3" as three separate copies without a quantity field.
  // The cart should merge them into one row with quantity 3; it currently shows three rows.
  it("merges repeated copies of the same product into one row", async () => {
    renderCart([rice, rice, rice]);
    await cartLoaded();
    expect(screen.getAllByLabelText("Remove Rice")).toHaveLength(1);
    expect(screen.getByRole("heading", { name: "Shopping Cart (3 items)" })).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("CartPage - payment preference", () => {
  it("defaults to Cash on Delivery when every item allows it", async () => {
    renderCart([{ ...rice, quantity: 1 }]);
    await cartLoaded();
    expect(screen.getByRole("button", { name: "Cash on Delivery" }).className).toContain("border-blue-600");
  });

  it("lets the customer switch to UPI when all items allow UPI", async () => {
    renderCart([{ ...rice, quantity: 1 }]);
    await cartLoaded();
    fireEvent.click(screen.getByRole("button", { name: "UPI Payment" }));
    expect(screen.getByRole("button", { name: "UPI Payment" }).className).toContain("border-blue-600");
  });

  it("keeps UPI chosen after the cart changes", async () => {
    renderCart([{ ...rice, quantity: 1 }]);
    await cartLoaded();
    fireEvent.click(screen.getByRole("button", { name: "UPI Payment" }));
    fireEvent.click(screen.getByLabelText("Increase quantity"));
    expect(screen.getByRole("button", { name: "UPI Payment" }).className).toContain("border-blue-600");
  });

  it("disables UPI and keeps COD when any item does not allow UPI", async () => {
    renderCart([{ ...rice, quantity: 1 }, { ...soap, quantity: 1 }]);
    await cartLoaded();
    expect(screen.getByRole("button", { name: "UPI Payment" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cash on Delivery" })).toBeEnabled();
  });

  it("disables COD and selects UPI when any item does not allow COD", async () => {
    renderCart([{ ...rice, allowCod: false, quantity: 1 }]);
    await cartLoaded();
    expect(screen.getByRole("button", { name: "Cash on Delivery" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "UPI Payment" }).className).toContain("border-blue-600");
  });

  it("disables both when the items share no payment mode", async () => {
    renderCart([{ ...rice, allowCod: false, quantity: 1 }, { ...soap, quantity: 1 }]);
    await cartLoaded();
    expect(screen.getByRole("button", { name: "Cash on Delivery" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "UPI Payment" })).toBeDisabled();
  });

  // FIXED (was a known issue): with no common payment mode the page still lets the customer continue to checkout.
  it("does not continue to checkout when no payment mode is possible", async () => {
    renderCart([{ ...rice, allowCod: false, quantity: 1 }, { ...soap, quantity: 1 }]);
    await cartLoaded();
    fireEvent.click(screen.getByRole("button", { name: /Proceed to Checkout/ }));
    expect(location().textContent).toBe("/ABC123/cart");
  });
});

/* ------------------------------------------------------------------ */
describe("CartPage - proceeding to checkout", () => {
  it("opens checkout with the cart, totals and payment mode in the navigation state", async () => {
    renderCart([{ ...rice, quantity: 2 }]);
    await cartLoaded();
    fireEvent.click(screen.getByRole("button", { name: /Proceed to Checkout/ }));
    expect(location().textContent).toBe("/ABC123/checkout");
    expect(location().dataset.search).toBe("?paymentMode=COD");
    const state = JSON.parse(location().dataset.state);
    expect(state).toMatchObject({ paymentMode: "COD", subTotal: 200, deliveryCharge: 30, total: 230, shopCode: "ABC123" });
    expect(state.cartItems).toHaveLength(1);
    expect(state.cartItems[0].quantity).toBe(2);
  });

  it("passes the chosen UPI mode", async () => {
    renderCart([{ ...rice, quantity: 1 }]);
    await cartLoaded();
    fireEvent.click(screen.getByRole("button", { name: "UPI Payment" }));
    fireEvent.click(screen.getByRole("button", { name: /Proceed to Checkout/ }));
    expect(location().dataset.search).toBe("?paymentMode=UPI");
  });
});

/* ------------------------------------------------------------------ */
describe("CartPage - 'You May Also Like'", () => {
  const section = () => screen.getByText("You May Also Like").closest("section");

  it("shows up to 4 products not in the cart: same category first, never out of stock", async () => {
    renderCart([{ ...rice, quantity: 1 }]);
    await screen.findByText("You May Also Like");
    const s = within(section());
    ["Dal", "Sugar", "Soap", "Tea"].forEach((n) => expect(s.getByText(n)).toBeInTheDocument());
    expect(s.queryByText("Ghee")).toBeNull(); // 5th and 6th, cut off
    expect(s.queryByText("Flour")).toBeNull();
    expect(s.queryByText("Salt")).toBeNull(); // out of stock
    expect(s.queryByText("Rice")).toBeNull(); // already in cart
  });

  it("shows recommendations on an empty cart too", async () => {
    renderCart();
    await screen.findByText("You May Also Like");
    expect(within(section()).getAllByRole("button", { name: "Add to Cart" })).toHaveLength(4);
  });

  it("is hidden when the shop has no other products", async () => {
    setupApi([rice]);
    renderCart([{ ...rice, quantity: 1 }]);
    await cartLoaded();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/public/ABC123/products"));
    expect(screen.queryByText("You May Also Like")).toBeNull();
  });

  it("Add to Cart adds the product with quantity 1, shows a toast and removes it from the suggestions", async () => {
    renderCart([{ ...rice, quantity: 1 }]);
    await screen.findByText("You May Also Like");
    fireEvent.click(within(section()).getAllByRole("button", { name: "Add to Cart" })[0]);
    expect(toast.success).toHaveBeenCalledWith("Dal added to cart");
    expect(await screen.findByLabelText("Remove Dal")).toBeInTheDocument();
    expect(savedCart().find((i) => i.id === 3).quantity).toBe(1);
    expect(within(section()).queryByText("Dal")).toBeNull();
  });

  it("clicking a suggestion opens its product page", async () => {
    renderCart([{ ...rice, quantity: 1 }]);
    await screen.findByText("You May Also Like");
    fireEvent.click(within(section()).getByRole("button", { name: "Dal" }));
    expect(location().textContent).toBe("/ABC123/product/3");
  });

  it("Browse all returns to the shop", async () => {
    renderCart([{ ...rice, quantity: 1 }]);
    await screen.findByText("You May Also Like");
    fireEvent.click(screen.getByText("Browse all"));
    expect(location().textContent).toBe("/ABC123");
  });
});

/* ------------------------------------------------------------------ */
describe("CartPanel (cart on the shop page)", () => {
  function Harness({ initial = [], shopCode = "ABC123" }) {
    const [items, setItems] = useState(initial);
    return (
      <MemoryRouter initialEntries={["/"]}>
        <CartPanel cartItems={items} setCartItems={setItems} shopCode={shopCode} />
        <Probe />
      </MemoryRouter>
    );
  }
  const renderPanel = (initial, shopCode) => render(<Harness initial={initial} shopCode={shopCode} />);

  it("shows an empty state with order flow help", () => {
    renderPanel([]);
    expect(screen.getByText("Your cart is empty")).toBeInTheDocument();
    expect(screen.getByText("Order Flow")).toBeInTheDocument();
    expect(screen.getByText("Secure Checkout")).toBeInTheDocument();
  });

  it("lists items with prices, discount and quantity", () => {
    renderPanel([{ ...rice, quantity: 2 }]);
    expect(screen.getByText("Rice")).toBeInTheDocument();
    expect(screen.getByText("₹200", { selector: "span.font-extrabold" })).toBeInTheDocument();
    expect(screen.getByText("₹240")).toBeInTheDocument();
    expect(screen.getByText("17% OFF")).toBeInTheDocument();
    expect(screen.getByText("₹100 each")).toBeInTheDocument();
    expect(screen.getAllByText("Save ₹40")).toHaveLength(2); // header badge + item line
  });

  it("shows the item count and totals in the summary", () => {
    renderPanel([{ ...rice, quantity: 1 }, { ...soap, quantity: 1 }]);
    expect(screen.getByText("Subtotal (2 items)").parentElement).toHaveTextContent("₹150");
    expect(screen.getByText("Delivery").parentElement).toHaveTextContent("₹40");
    expect(screen.getByText("Order Total").parentElement).toHaveTextContent("₹190");
    expect(screen.getByText("Total Discount").parentElement).toHaveTextContent("-₹26");
  });

  it("makes delivery FREE at a subtotal of 500 or more", () => {
    renderPanel([{ ...rice, quantity: 5 }]);
    expect(screen.getByText("Delivery").parentElement).toHaveTextContent("FREE");
  });

  it("increase, decrease and remove update the cart", () => {
    renderPanel([{ ...rice, quantity: 1 }, { ...soap, quantity: 1 }]);
    fireEvent.click(screen.getAllByLabelText("Increase quantity")[0]);
    expect(screen.getByText("Subtotal (3 items)")).toBeInTheDocument();
    fireEvent.click(screen.getAllByLabelText("Decrease quantity")[0]);
    fireEvent.click(screen.getAllByLabelText("Decrease quantity")[0]);
    expect(screen.queryByText("Rice")).toBeNull();
    fireEvent.click(screen.getByLabelText("Remove Soap"));
    expect(screen.getByText("Your cart is empty")).toBeInTheDocument();
  });

  it("View Cart opens the cart page under the shop code", () => {
    renderPanel([{ ...rice, quantity: 1 }]);
    fireEvent.click(screen.getByText("View Cart", { selector: "button" }));
    expect(location().textContent).toBe("/ABC123/cart");
  });

  it("Proceed to Checkout sends the cart, totals and payment mode to checkout", () => {
    renderPanel([{ ...rice, quantity: 2 }]);
    fireEvent.click(screen.getByRole("button", { name: /Proceed to Checkout/ }));
    expect(location().textContent).toBe("/ABC123/checkout");
    expect(location().dataset.search).toBe("?paymentMode=COD");
    expect(JSON.parse(location().dataset.state)).toMatchObject({ paymentMode: "COD", subTotal: 200, deliveryCharge: 30, total: 230 });
  });

  it("uses paths without a shop prefix when no shop code is given", () => {
    renderPanel([{ ...rice, quantity: 1 }], null);
    fireEvent.click(screen.getByRole("button", { name: /Proceed to Checkout/ }));
    expect(location().textContent).toBe("/checkout");
  });

  it("disables the payment modes that an item does not allow", () => {
    renderPanel([{ ...rice, quantity: 1 }, { ...soap, quantity: 1 }]);
    expect(screen.getByRole("button", { name: "UPI" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "COD" })).toBeEnabled();
  });

  it("selects UPI automatically when COD is not allowed", () => {
    renderPanel([{ ...rice, allowCod: false, quantity: 1 }]);
    expect(screen.getByRole("button", { name: "COD" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "UPI" }).className).toContain("bg-gray-900");
  });

  it("lets the customer pick UPI when both are allowed", () => {
    renderPanel([{ ...rice, quantity: 1 }]);
    fireEvent.click(screen.getByRole("button", { name: "UPI" }));
    expect(screen.getByRole("button", { name: "UPI" }).className).toContain("bg-gray-900");
  });

  // FIXED (was a known issue): the panel resets the payment choice to COD whenever the cart changes.
  it("keeps UPI chosen after the quantity changes", () => {
    renderPanel([{ ...rice, quantity: 1 }]);
    fireEvent.click(screen.getByRole("button", { name: "UPI" }));
    fireEvent.click(screen.getByLabelText("Increase quantity"));
    expect(screen.getByRole("button", { name: "UPI" }).className).toContain("bg-gray-900");
  });

  it("opens the drawer when the 'qshopn:open-cart' event is fired and toggles it by the handle", () => {
    const { container } = renderPanel([{ ...rice, quantity: 1 }]);
    const drawer = container.querySelector(".rounded-t-3xl.fixed");
    expect(drawer.className).toContain("translate-y-[calc(100%-72px)]");
    act(() => {
      window.dispatchEvent(new Event("qshopn:open-cart"));
    });
    expect(drawer.className).toMatch(/\btranslate-y-0\b/);
    expect(screen.getByText("Close")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Your Cart", { selector: "p" }));
    expect(screen.getByText("View Cart", { selector: "span" })).toBeInTheDocument();
  });

  it("the tablet cart button toggles the drawer and shows the unit count", () => {
    renderPanel([{ ...rice, quantity: 3 }]);
    const toggle = screen.getByLabelText("Toggle cart");
    expect(within(toggle).getByText("3")).toBeInTheDocument();
    fireEvent.click(toggle);
    expect(screen.getByText("Close")).toBeInTheDocument();
  });

  it("stops listening for the open-cart event after unmount", () => {
    const spy = vi.spyOn(window, "removeEventListener");
    const { unmount } = renderPanel([]);
    unmount();
    expect(spy).toHaveBeenCalledWith("qshopn:open-cart", expect.any(Function));
    spy.mockRestore();
  });
});

