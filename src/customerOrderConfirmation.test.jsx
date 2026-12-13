import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import api from "@/lib/axios";
import OrderConfirmation from "@/pages/publicpage/OrderConfirmation";

vi.mock("@/lib/axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    defaults: { withCredentials: true },
    interceptors: { request: { handlers: [] }, response: { handlers: [] } },
  },
}));

const shop = { publicCode: "ABC123", shopName: "My Cool Shop", active: true };
const rice = { id: 1, name: "Rice", sellingPrice: 100, mrpPrice: 120, imageUrls: ["/rice.png"] };
const soap = { id: 2, name: "Soap", sellingPrice: 50, imageUrls: [] };

const baseOrder = {
  orderId: "ORD-1",
  form: {
    customerName: "Asha K",
    customerPhone: "9876543210",
    customerEmail: "asha@example.com",
    deliveryAddress: "12 Main Street, Chennai",
  },
  cartItems: [{ ...rice, quantity: 2 }, { ...soap, quantity: 1 }],
  total: 280,
  paymentMode: "COD",
};

function Probe() {
  const loc = useLocation();
  return <div data-testid="location">{loc.pathname}</div>;
}

function renderPage(state = baseOrder) {
  sessionStorage.setItem("activeShopCode", "ABC123");
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <MemoryRouter initialEntries={[{ pathname: "/ABC123/confirmed", state }]}>
        <Routes>
          <Route path="/:shopCode/confirmed" element={<><OrderConfirmation /><Probe /></>} />
          <Route path="*" element={<Probe />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const location = () => screen.getByTestId("location");
const loaded = () => screen.findByRole("heading", { name: "Order Confirmation" });

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  localStorage.clear();
  global.URL.createObjectURL = vi.fn(() => "blob:qr");
  api.get.mockImplementation((url) => {
    if (url === "/api/public/ABC123") return Promise.resolve({ data: shop });
    if (url.endsWith("/features")) return Promise.resolve({ data: { features: [] } });
    if (url.endsWith("/offer")) return Promise.resolve({ data: { active: false } });
    if (url.endsWith("/qr")) return Promise.resolve({ data: new Blob(["x"]) });
    return Promise.reject(new Error(`unmocked ${url}`));
  });
});

/* ------------------------------------------------------------------ */
describe("OrderConfirmation - when there is no order", () => {
  it("shows 'Session Expired' with no state and nothing saved", async () => {
    renderPage(null);
    expect(await screen.findByText("Session Expired")).toBeInTheDocument();
    expect(screen.getByText("Order details are no longer available.")).toBeInTheDocument();
  });

  it("shows 'Session Expired' when the state has no customer form", async () => {
    renderPage({ orderId: "X", cartItems: [rice] });
    expect(await screen.findByText("Session Expired")).toBeInTheDocument();
  });

  it("shows 'Session Expired' when the cart is empty", async () => {
    renderPage({ ...baseOrder, cartItems: [] });
    expect(await screen.findByText("Session Expired")).toBeInTheDocument();
  });

  it("shows 'Session Expired' for an empty state object", async () => {
    renderPage({});
    expect(await screen.findByText("Session Expired")).toBeInTheDocument();
  });

  it("Back to Shop returns to the shop", async () => {
    renderPage(null);
    fireEvent.click(await screen.findByText("Back to Shop"));
    expect(location().textContent).toBe("/ABC123");
  });

  it("falls back to the last order remembered in sessionStorage", async () => {
    sessionStorage.setItem("lastOrder", JSON.stringify({ ...baseOrder, orderId: "SAVED-7" }));
    renderPage(null);
    await loaded();
    expect(screen.getByText("SAVED-7")).toBeInTheDocument();
  });

  it("ignores a corrupted saved order", async () => {
    sessionStorage.setItem("lastOrder", "{bad");
    renderPage(null);
    expect(await screen.findByText("Session Expired")).toBeInTheDocument();
  });

  it("prefers the order in the navigation state over the saved one", async () => {
    sessionStorage.setItem("lastOrder", JSON.stringify({ ...baseOrder, orderId: "OLD" }));
    renderPage({ ...baseOrder, orderId: "NEW" });
    await loaded();
    expect(screen.getByText("NEW")).toBeInTheDocument();
    expect(screen.queryByText("OLD")).toBeNull();
  });
});

/* ------------------------------------------------------------------ */
describe("OrderConfirmation - confirmation banner", () => {
  it("thanks the customer by name and shows the order id", async () => {
    renderPage();
    await loaded();
    expect(screen.getByText("Thank you, Asha K! Your order is confirmed.")).toBeInTheDocument();
    expect(screen.getByText("ORD-1")).toBeInTheDocument();
    expect(screen.getByText("3. Confirmed")).toBeInTheDocument();
  });

  it("labels a COD order 'Cash on Delivery' and the total 'Payable'", async () => {
    renderPage();
    await loaded();
    expect(screen.getByText("Cash on Delivery")).toBeInTheDocument();
    expect(screen.getByText("Total Payable")).toBeInTheDocument();
    expect(screen.getByText("Secure UPI & COD")).toBeInTheDocument();
  });

  // FIXED: it used to say "Paid via UPI" / "Total Paid" before the shop owner had verified the payment
  it("labels a UPI order as waiting for the shop to verify the payment", async () => {
    renderPage({ ...baseOrder, paymentMode: "UPI" });
    await loaded();
    expect(screen.getByText("UPI payment - shop is verifying")).toBeInTheDocument();
    expect(screen.getByText("Total Amount")).toBeInTheDocument();
    expect(screen.getByText("Secure UPI Transaction")).toBeInTheDocument();
  });

  it("defaults to COD when the payment mode is missing", async () => {
    const { paymentMode, ...rest } = baseOrder;
    renderPage(rest);
    await loaded();
    expect(screen.getByText("Cash on Delivery")).toBeInTheDocument();
  });

  // FIXED (was a known issue): for UPI the shop owner still has to verify the screenshot, yet the page says "Paid via UPI".
  it("does not claim a UPI order is already paid before the owner verifies it", async () => {
    renderPage({ ...baseOrder, paymentMode: "UPI" });
    await loaded();
    expect(screen.queryByText("Paid via UPI")).toBeNull();
  });

  it("Track Order opens the tracking page and Continue Shopping the shop", async () => {
    renderPage();
    await loaded();
    fireEvent.click(screen.getByText("Track Order"));
    expect(location().textContent).toBe("/ABC123/order-track");
  });

  it("Continue Shopping returns to the shop", async () => {
    renderPage();
    await loaded();
    fireEvent.click(screen.getByText("Continue Shopping"));
    expect(location().textContent).toBe("/ABC123");
  });

  it("Back to Shop in the header returns to the shop", async () => {
    renderPage();
    await loaded();
    fireEvent.click(screen.getByText("Back to Shop"));
    expect(location().textContent).toBe("/ABC123");
  });
});

/* ------------------------------------------------------------------ */
describe("OrderConfirmation - order status timeline", () => {
  it("shows the four stages with their expected times", async () => {
    renderPage();
    await loaded();
    ["Order Placed", "Processing", "Shipped", "Delivered"].forEach((s) => expect(screen.getByText(s)).toBeInTheDocument());
    expect(screen.getByText("Just now")).toBeInTheDocument();
    expect(screen.getByText("~2 hours")).toBeInTheDocument();
    expect(screen.getByText("1–2 days")).toBeInTheDocument();
    expect(screen.getByText("3–5 days")).toBeInTheDocument();
  });

  it("marks only 'Order Placed' as complete", async () => {
    const { container } = renderPage();
    await loaded();
    expect(container.querySelectorAll(".bg-emerald-600.border-emerald-600")).toHaveLength(1);
  });
});

/* ------------------------------------------------------------------ */
describe("OrderConfirmation - order summary", () => {
  it("lists each item with quantity, price and line total", async () => {
    renderPage();
    await loaded();
    expect(screen.getByText("Rice")).toBeInTheDocument();
    expect(screen.getByText("Qty: 2 × ₹100")).toBeInTheDocument();
    expect(screen.getByText("₹200", { selector: "p.font-semibold" })).toBeInTheDocument();
    expect(screen.getByText("₹240")).toBeInTheDocument(); // struck M.R.P for 2 units
    expect(screen.getByText("Soap")).toBeInTheDocument();
    expect(screen.getByText("Qty: 1 × ₹50")).toBeInTheDocument();
  });

  it("shows the unit count", async () => {
    renderPage();
    await loaded();
    expect(screen.getByText("3 items")).toBeInTheDocument();
  });

  it("uses 'item' for one unit and treats a missing quantity as 1", async () => {
    renderPage({ ...baseOrder, cartItems: [rice], total: 100 });
    await loaded();
    expect(screen.getByText("1 item")).toBeInTheDocument();
  });

  it("works out delivery as the total minus the subtotal", async () => {
    renderPage();
    await loaded();
    expect(screen.getByText("Subtotal").parentElement).toHaveTextContent("₹250");
    expect(screen.getByText("Delivery").parentElement).toHaveTextContent("₹30");
    expect(screen.getByText("Total Payable").parentElement).toHaveTextContent("₹280");
  });

  it("shows FREE delivery when the total equals the subtotal", async () => {
    renderPage({ ...baseOrder, total: 250 });
    await loaded();
    expect(screen.getByText("Delivery").parentElement).toHaveTextContent("FREE");
  });

  it("never shows a negative delivery charge", async () => {
    renderPage({ ...baseOrder, total: 100 });
    await loaded();
    expect(screen.getByText("Delivery").parentElement).toHaveTextContent("FREE");
  });

  it("formats large totals with Indian grouping", async () => {
    renderPage({ ...baseOrder, total: 125000, cartItems: [{ ...rice, sellingPrice: 125000, quantity: 1 }] });
    await loaded();
    expect(screen.getByText("Total Payable").parentElement).toHaveTextContent("₹1,25,000");
  });

  it("shows a bag icon instead of a picture for items without images", async () => {
    const { container } = renderPage();
    await loaded();
    expect(container.querySelectorAll("img[src='/rice.png']")).toHaveLength(1);
  });
});

/* ------------------------------------------------------------------ */
describe("OrderConfirmation - delivery details", () => {
  it("shows the customer, phone, email and address", async () => {
    renderPage();
    await loaded();
    const details = screen.getByText("Delivery Details").closest("div.rounded-lg");
    expect(details).toHaveTextContent("Asha K");
    expect(details).toHaveTextContent("9876543210");
    expect(details).toHaveTextContent("asha@example.com");
    expect(details).toHaveTextContent("12 Main Street, Chennai");
  });

  it("omits the email row when no email was given", async () => {
    renderPage({ ...baseOrder, form: { ...baseOrder.form, customerEmail: "" } });
    await loaded();
    expect(screen.queryByText("Email")).toBeNull();
  });

  it("shows seller details and a link back to the shop", async () => {
    renderPage();
    await loaded();
    expect(screen.getByText("Ships from")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Sold by").nextElementSibling);
    expect(location().textContent).toBe("/ABC123");
  });
});
