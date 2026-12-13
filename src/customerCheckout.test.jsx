import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import toast from "react-hot-toast";
import api from "@/lib/axios";
import CheckoutPage from "@/pages/publicpage/CheckoutPage";
import OrderSuccessScreen from "@/pages/publicpage/OrderSuccessScreen";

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

// The success animation waits 2.5 s before redirecting; the stand-in lets the test trigger it instantly.
vi.mock("@/pages/publicpage/OrderSuccessScreen", () => ({
  default: ({ message, onDone }) => (
    <div>
      <span>{message}</span>
      <button onClick={onDone}>finish-success</button>
    </div>
  ),
}));

const shop = { publicCode: "ABC123", shopName: "My Cool Shop", active: true };
const rice = { id: 1, name: "Rice", sellingPrice: 100, mrpPrice: 120, allowCod: true, allowUpi: true, deliveryCharge: 30, imageUrls: ["/rice.png"] };
const soap = { id: 2, name: "Soap", sellingPrice: 50, allowCod: true, allowUpi: false, deliveryCharge: 40, imageUrls: [] };

function setupApi() {
  api.get.mockImplementation((url) => {
    if (url === "/api/public/ABC123") return Promise.resolve({ data: shop });
    if (url.endsWith("/features")) return Promise.resolve({ data: { features: [] } });
    if (url.endsWith("/offer")) return Promise.resolve({ data: { active: false } });
    if (url.endsWith("/qr")) return Promise.resolve({ data: new Blob(["x"]) });
    return Promise.reject(new Error(`unmocked ${url}`));
  });
}

function Probe() {
  const loc = useLocation();
  return (
    <div data-testid="location" data-state={JSON.stringify(loc.state ?? null)}>
      {loc.pathname}
    </div>
  );
}

function renderCheckout({ state, search = "" } = {}) {
  sessionStorage.setItem("activeShopCode", "ABC123");
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <MemoryRouter initialEntries={[{ pathname: "/ABC123/checkout", search, state }]}>
        <Routes>
          <Route path="/:shopCode/checkout" element={<><CheckoutPage /><Probe /></>} />
          <Route path="*" element={<Probe />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const withCart = (items, extra = {}) => ({ cartItems: items, shopCode: "ABC123", deliveryCharge: 30, ...extra });
const location = () => screen.getByTestId("location");
const loaded = () => screen.findByRole("heading", { name: "Checkout" });
const field = (name) => document.querySelector(`[name="${name}"]`);
const fillValid = () => {
  fireEvent.change(field("customerName"), { target: { value: "  Asha K " } });
  fireEvent.change(field("customerPhone"), { target: { value: " 9876543210 " } });
  fireEvent.change(field("customerEmail"), { target: { value: " asha@example.com " } });
  fireEvent.change(field("deliveryAddress"), { target: { value: " 12 Main Street, Chennai 600001 " } });
  fireEvent.change(field("notes") || document.createElement("input"), { target: { value: "" } });
};
const placeOrder = () => fireEvent.click(screen.getByRole("button", { name: /Place Your Order|Placing Order/ }));
const radioBtn = (re) => screen.getByText(re).closest("button");

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  global.URL.createObjectURL = vi.fn(() => "blob:qr");
  setupApi();
});

/* ------------------------------------------------------------------ */
describe("CheckoutPage - empty state", () => {
  it("shows an empty message when opened without a cart", async () => {
    renderCheckout();
    expect(await screen.findByText("Your cart is empty")).toBeInTheDocument();
    expect(screen.queryByText("1. Delivery Address")).toBeNull();
  });

  it("Continue Shopping returns to the shop", async () => {
    renderCheckout();
    fireEvent.click(await screen.findByText("Continue Shopping"));
    expect(location().textContent).toBe("/ABC123");
  });
});

/* ------------------------------------------------------------------ */
describe("CheckoutPage - page layout and summary", () => {
  it("shows the heading, steps and a Back to Shop link", async () => {
    renderCheckout({ state: withCart([{ ...rice, quantity: 1 }]) });
    await loaded();
    expect(screen.getByText("1. Cart")).toBeInTheDocument();
    expect(screen.getByText("3. Confirmation")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Back to Shop"));
    expect(location().textContent).toBe("/ABC123");
  });

  it("shows the delivery form with required markers and an optional email", async () => {
    renderCheckout({ state: withCart([{ ...rice, quantity: 1 }]) });
    await loaded();
    expect(screen.getByText("1. Delivery Address")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Enter full name")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("+91 98765 43210")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("you@example.com")).toBeInTheDocument();
    expect(screen.getByText("(optional)")).toBeInTheDocument();
    expect(screen.getAllByText("*")).toHaveLength(3);
  });

  it("lists each item with quantity, unit price and line total", async () => {
    renderCheckout({ state: withCart([{ ...rice, quantity: 2 }]) });
    await loaded();
    expect(screen.getByText("Rice")).toBeInTheDocument();
    expect(screen.getByText("Qty: 2 × ₹100")).toBeInTheDocument();
    expect(screen.getByText("₹200", { selector: "p.font-semibold" })).toBeInTheDocument();
    expect(screen.getByText("₹240")).toBeInTheDocument();
  });

  it("shows units, subtotal, discount, delivery and total", async () => {
    renderCheckout({ state: withCart([{ ...rice, quantity: 2 }]) });
    await loaded();
    expect(screen.getByText("2 items")).toBeInTheDocument();
    expect(screen.getByText("Subtotal").parentElement).toHaveTextContent("₹200");
    expect(screen.getByText("Discount").parentElement).toHaveTextContent("-₹40");
    expect(screen.getByText("Delivery").parentElement).toHaveTextContent("₹30");
    expect(screen.getByText("Order Total").parentElement).toHaveTextContent("₹230");
    expect(screen.getByRole("button", { name: /Place Your Order • ₹230/ })).toBeInTheDocument();
  });

  it("shows FREE delivery when the cart page passed no charge", async () => {
    renderCheckout({ state: withCart([{ ...rice, quantity: 5 }], { deliveryCharge: 0 }) });
    await loaded();
    expect(screen.getByText("Delivery").parentElement).toHaveTextContent("FREE");
    expect(screen.getByText("Order Total").parentElement).toHaveTextContent("₹500");
  });

  it("uses 'item' for a single unit and treats a missing quantity as 1", async () => {
    renderCheckout({ state: withCart([{ ...rice }]) });
    await loaded();
    expect(screen.getByText("1 item")).toBeInTheDocument();
  });

  // FIXED (was a known issue): "Buy Now" on the product page sends the cart without a delivery charge,
  // so checkout shows FREE delivery even when the product charges for delivery.
  it("charges the product's delivery fee for a Buy Now checkout", async () => {
    renderCheckout({ state: { cartItems: [{ ...rice, quantity: 1 }], shopCode: "ABC123" } });
    await loaded();
    expect(screen.getByText("Delivery").parentElement).toHaveTextContent("₹30");
  });

  it("shows the seller fallbacks and a payment note", async () => {
    renderCheckout({ state: withCart([{ ...rice, quantity: 1 }]) });
    await loaded();
    expect(screen.getByText("Ships from")).toBeInTheDocument();
    expect(screen.getByText("Sold by")).toBeInTheDocument();
    expect(screen.getByText("Secure UPI & COD")).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("CheckoutPage - payment method", () => {
  const cart = (items = [{ ...rice, quantity: 1 }], extra) => withCart(items, extra);

  it("defaults to Cash on Delivery", async () => {
    renderCheckout({ state: cart() });
    await loaded();
    expect(radioBtn(/Cash on Delivery \(COD\)/).className).toContain("border-blue-600");
  });

  it("uses the payment mode from the URL first", async () => {
    renderCheckout({ state: cart([{ ...rice, quantity: 1 }], { paymentMode: "COD" }), search: "?paymentMode=UPI" });
    await loaded();
    expect(radioBtn(/^UPI Payment$/).className).toContain("border-blue-600");
    expect(screen.getByText("3. UPI Payment")).toBeInTheDocument();
    expect(screen.getByText("Secure UPI Transaction")).toBeInTheDocument();
  });

  it("uses the payment mode from the cart page state when there is none in the URL", async () => {
    renderCheckout({ state: cart([{ ...rice, quantity: 1 }], { paymentMode: "UPI" }) });
    await loaded();
    expect(radioBtn(/^UPI Payment$/).className).toContain("border-blue-600");
  });

  it("explains what happens next when UPI is chosen", async () => {
    renderCheckout({ state: cart() });
    await loaded();
    expect(screen.queryByText(/Place your order to get the UPI QR code/)).toBeNull();
    fireEvent.click(radioBtn(/^UPI Payment$/));
    expect(screen.getByText(/Place your order to get the UPI QR code/)).toBeInTheDocument();
  });

  it("switches from UPI to COD and back", async () => {
    renderCheckout({ state: cart() });
    await loaded();
    fireEvent.click(radioBtn(/^UPI Payment$/));
    expect(radioBtn(/^UPI Payment$/).className).toContain("border-blue-600");
    fireEvent.click(radioBtn(/Cash on Delivery \(COD\)/));
    expect(radioBtn(/Cash on Delivery \(COD\)/).className).toContain("border-blue-600");
  });

  it("disables UPI when an item does not allow it, and says why", async () => {
    renderCheckout({ state: cart([{ ...rice, quantity: 1 }, { ...soap, quantity: 1 }]) });
    await loaded();
    expect(radioBtn(/^UPI Payment$/)).toBeDisabled();
    expect(screen.getByText("Not available for items in your cart")).toBeInTheDocument();
  });

  it("starts on UPI when COD is not allowed", async () => {
    renderCheckout({ state: cart([{ ...rice, allowCod: false, quantity: 1 }]) });
    await loaded();
    expect(radioBtn(/Cash on Delivery \(COD\)/)).toBeDisabled();
    expect(radioBtn(/^UPI Payment$/).className).toContain("border-blue-600");
  });

  it("falls back to COD when the URL asks for UPI but UPI is not allowed", async () => {
    renderCheckout({ state: cart([{ ...soap, quantity: 1 }]), search: "?paymentMode=UPI" });
    await loaded();
    expect(radioBtn(/Cash on Delivery \(COD\)/).className).toContain("border-blue-600");
  });

  // FIXED (was a known issue): when no payment method is possible, the page keeps the requested one and lets the order through.
  it("does not place an order when no payment method is allowed for the cart", async () => {
    renderCheckout({ state: cart([{ ...rice, allowCod: false, allowUpi: false, quantity: 1 }]) });
    await loaded();
    fillValid();
    placeOrder();
    await act(async () => {});
    expect(api.post).not.toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ */
describe("CheckoutPage - validation", () => {
  const start = async () => {
    renderCheckout({ state: withCart([{ ...rice, quantity: 1 }]) });
    await loaded();
  };

  it("asks for the required details when the form is empty", async () => {
    await start();
    placeOrder();
    expect(toast.error).toHaveBeenCalledWith("Please fill all required delivery details");
    expect(api.post).not.toHaveBeenCalled();
  });

  it.each([
    ["customerName", "name"],
    ["customerPhone", "phone"],
    ["deliveryAddress", "address"],
  ])("blocks the order when the %s is missing", async (missing) => {
    await start();
    fillValid();
    fireEvent.change(field(missing), { target: { value: "" } });
    placeOrder();
    expect(toast.error).toHaveBeenCalledWith("Please fill all required delivery details");
    expect(api.post).not.toHaveBeenCalled();
  });

  it("treats whitespace-only values as empty", async () => {
    await start();
    fillValid();
    fireEvent.change(field("customerName"), { target: { value: "    " } });
    placeOrder();
    expect(api.post).not.toHaveBeenCalled();
  });

  it("does not need an email", async () => {
    api.post.mockResolvedValueOnce({ data: { orderId: "O1", amount: 130 } });
    await start();
    fillValid();
    fireEvent.change(field("customerEmail"), { target: { value: "" } });
    placeOrder();
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    expect(api.post.mock.calls[0][1].customerEmail).toBe("");
  });

  // FIXED (was a known issue): the delivery fields are not inside a <form>, so type="email" is never enforced
  // and the phone number is only checked for being non-empty.
  it("rejects a clearly invalid phone number", async () => {
    await start();
    fillValid();
    fireEvent.change(field("customerPhone"), { target: { value: "12" } });
    placeOrder();
    await act(async () => {});
    expect(api.post).not.toHaveBeenCalled();
  });

  it("rejects an invalid email address", async () => {
    await start();
    fillValid();
    fireEvent.change(field("customerEmail"), { target: { value: "not-an-email" } });
    placeOrder();
    await act(async () => {});
    expect(api.post).not.toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ */
describe("CheckoutPage - placing a COD order", () => {
  it("sends trimmed details and the items to the shop's order endpoint", async () => {
    api.post.mockResolvedValueOnce({ data: { orderId: "ORD-1", amount: 230 } });
    renderCheckout({ state: withCart([{ ...rice, quantity: 2 }, { ...soap, quantity: undefined }]) });
    await loaded();
    fillValid();
    placeOrder();
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    expect(api.post).toHaveBeenCalledWith("/api/public/ABC123/order?paymentMode=COD", {
      customerName: "Asha K",
      customerEmail: "asha@example.com",
      customerPhone: "9876543210",
      deliveryAddress: "12 Main Street, Chennai 600001",
      notes: "",
      items: [
        { productId: 1, quantity: 2 },
        { productId: 2, quantity: 1 },
      ],
    });
  });

  it("shows the success screen, then opens the confirmation page with the order", async () => {
    api.post.mockResolvedValueOnce({ data: { orderId: "ORD-1", amount: 230 } });
    renderCheckout({ state: withCart([{ ...rice, quantity: 2 }]) });
    await loaded();
    fillValid();
    placeOrder();
    expect(await screen.findByText(/Order Confirmed/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("finish-success"));
    expect(location().textContent).toBe("/ABC123/confirmed");
    const state = JSON.parse(location().dataset.state);
    expect(state).toMatchObject({ orderId: "ORD-1", total: 230, paymentMode: "COD" });
    expect(state.cartItems).toHaveLength(1);
    expect(state.form.customerName).toBe("  Asha K ");
  });

  it("remembers the last order in sessionStorage", async () => {
    api.post.mockResolvedValueOnce({ data: { orderId: "ORD-1", amount: 230 } });
    renderCheckout({ state: withCart([{ ...rice, quantity: 2 }]) });
    await loaded();
    fillValid();
    placeOrder();
    await screen.findByText(/Order Confirmed/);
    expect(JSON.parse(sessionStorage.getItem("lastOrder"))).toMatchObject({ orderId: "ORD-1", paymentMode: "COD" });
  });

  it("disables the button and shows 'Placing Order...' while the order is being sent", async () => {
    let resolve;
    api.post.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    renderCheckout({ state: withCart([{ ...rice, quantity: 1 }]) });
    await loaded();
    fillValid();
    placeOrder();
    const btn = await screen.findByRole("button", { name: /Placing Order/ });
    expect(btn).toBeDisabled();
    resolve({ data: { orderId: "O", amount: 130 } });
    await screen.findByText(/Order Confirmed/);
  });

  // FIXED (was a known issue): nothing removes the saved cart after an order, so the same items come back on the next visit.
  it("empties the saved cart after a successful order", async () => {
    localStorage.setItem("cart_ABC123", JSON.stringify([{ ...rice, quantity: 1 }]));
    api.post.mockResolvedValueOnce({ data: { orderId: "O", amount: 130 } });
    renderCheckout({ state: withCart([{ ...rice, quantity: 1 }]) });
    await loaded();
    fillValid();
    placeOrder();
    await screen.findByText(/Order Confirmed/);
    fireEvent.click(screen.getByText("finish-success"));
    expect(localStorage.getItem("cart_ABC123")).toBeNull();
  });
});

describe("CheckoutPage - placing a UPI order", () => {
  it("uses paymentMode=UPI and opens the UPI payment page with the server's amount", async () => {
    api.post.mockResolvedValueOnce({ data: { orderId: "ORD-9", amount: 999 } });
    renderCheckout({ state: withCart([{ ...rice, quantity: 1 }]), search: "?paymentMode=UPI" });
    await loaded();
    fillValid();
    placeOrder();
    await waitFor(() => expect(location().textContent).toBe("/ABC123/payment/upi"));
    expect(api.post.mock.calls[0][0]).toBe("/api/public/ABC123/order?paymentMode=UPI");
    const state = JSON.parse(location().dataset.state);
    expect(state).toMatchObject({ orderId: "ORD-9", total: 999 });
    expect(state.cartItems).toHaveLength(1);
    expect(screen.queryByText(/Order Confirmed/)).toBeNull();
  });
});

describe("CheckoutPage - failures", () => {
  const attempt = async () => {
    renderCheckout({ state: withCart([{ ...rice, quantity: 1 }]) });
    await loaded();
    fillValid();
    placeOrder();
  };

  it("shows the server's message and stays on the page", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.post.mockRejectedValueOnce({ response: { data: { message: "Product out of stock" } } });
    await attempt();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Product out of stock"));
    expect(location().textContent).toBe("/ABC123/checkout");
    expect(screen.queryByText(/Order Confirmed/)).toBeNull();
    err.mockRestore();
  });

  it("falls back to a generic message and re-enables the button", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.post.mockRejectedValueOnce(new Error("network"));
    await attempt();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Failed to place order"));
    expect(screen.getByRole("button", { name: /Place Your Order/ })).toBeEnabled();
    err.mockRestore();
  });

  it("does not save a last order when the order fails", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.post.mockRejectedValueOnce(new Error("x"));
    await attempt();
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(sessionStorage.getItem("lastOrder")).toBeNull();
    err.mockRestore();
  });
});

/* ------------------------------------------------------------------ */
describe("OrderSuccessScreen", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  // the module is mocked above for CheckoutPage; load the real one for these tests
  const loadReal = async () => (await vi.importActual("@/pages/publicpage/OrderSuccessScreen")).default;

  it("shows the message and a redirect note", async () => {
    const Real = await loadReal();
    render(<Real message="Order Confirmed" onDone={() => {}} />);
    expect(screen.getByText("Order Confirmed")).toBeInTheDocument();
    expect(screen.getByText("Redirecting to confirmation...")).toBeInTheDocument();
  });

  it("uses a default message", async () => {
    const Real = await loadReal();
    render(<Real onDone={() => {}} />);
    expect(screen.getByText("Order Placed Successfully!")).toBeInTheDocument();
  });

  it("calls onDone after 2.5 seconds, not before", async () => {
    const Real = await loadReal();
    const onDone = vi.fn();
    render(<Real onDone={onDone} />);
    act(() => vi.advanceTimersByTime(2400));
    expect(onDone).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(200));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("does not call onDone if it is removed first", async () => {
    const Real = await loadReal();
    const onDone = vi.fn();
    const { unmount } = render(<Real onDone={onDone} />);
    unmount();
    act(() => vi.advanceTimersByTime(5000));
    expect(onDone).not.toHaveBeenCalled();
  });
});

