import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import api from "@/lib/axios";
import OrderTrackPage, { OrderDetail, StatusBadge } from "@/pages/publicpage/OrderTrackPage";
import OrderStatusStepper from "@/components/publicshop/OrderStatusStepper";

vi.mock("@/lib/axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    patch: vi.fn(),
    defaults: { withCredentials: true },
    interceptors: { request: { handlers: [] }, response: { handlers: [] } },
  },
}));

vi.mock("qrcode.react", () => ({
  QRCodeCanvas: ({ value }) => <canvas data-testid="qr" data-value={value} />,
}));

const shop = { publicCode: "ABC123", shopName: "My Cool Shop", active: true };
const UPI_LINK = "upi://pay?pa=shop@upi&pn=Shop&am=230&tn=Order";

const makeOrder = (over = {}) => ({
  orderId: "ORD-9",
  status: "NEW",
  paymentMode: "COD",
  totalAmount: 1230,
  shopName: "My Cool Shop",
  createdAt: "2025-03-10T12:00:00Z",
  lastUpdated: "2025-03-11T12:00:00Z",
  ...over,
});

let orderResult;
let payLinkResult;
function setupApi(order = makeOrder()) {
  orderResult = () => Promise.resolve({ data: order });
  payLinkResult = () => Promise.resolve({ data: { upiLink: UPI_LINK } });
  api.get.mockImplementation((url) => {
    if (url === "/api/public/ABC123") return Promise.resolve({ data: shop });
    if (url.endsWith("/features")) return Promise.resolve({ data: { features: [] } });
    if (url.endsWith("/offer")) return Promise.resolve({ data: { active: false } });
    if (url.endsWith("/qr")) return Promise.resolve({ data: new Blob(["x"]) });
    if (url.endsWith("/order-status")) return orderResult();
    if (url.endsWith("/pay-upi")) return payLinkResult();
    return Promise.reject(new Error(`unmocked ${url}`));
  });
}

function renderTrack() {
  sessionStorage.setItem("activeShopCode", "ABC123");
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <MemoryRouter initialEntries={["/ABC123/order-track"]}>
        <Routes>
          <Route path="/:shopCode/order-track" element={<OrderTrackPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const emailInput = () => screen.getByPlaceholderText("Enter your email address");
const orderInput = () => screen.getByPlaceholderText("e.g., ORD-2024-78542");
const trackButton = () => screen.getByRole("button", { name: /Track Order|Tracking/ });

async function track(order) {
  if (order) setupApi(order);
  renderTrack();
  fireEvent.change(await screen.findByPlaceholderText("Enter your email address"), { target: { value: "asha@example.com" } });
  fireEvent.change(orderInput(), { target: { value: "ORD-9" } });
  fireEvent.click(trackButton());
  await screen.findByText("Order Details");
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  window.alert = vi.fn();
  global.URL.createObjectURL = vi.fn(() => "blob:shot");
  global.URL.revokeObjectURL = vi.fn();
  setupApi();
});

/* ------------------------------------------------------------------ */
describe("OrderTrackPage - tracking form", () => {
  it("shows the page title, the email field and the how-it-works steps", async () => {
    renderTrack();
    expect(await screen.findByText("AdvueQShop - Order Track")).toBeInTheDocument();
    expect(emailInput()).toBeInTheDocument();
    expect(screen.getByText("How Tracking Works")).toBeInTheDocument();
    ["Enter Order Details", "Track Shipment Status", "Complete Pending Payment", "Request Order Cancellation"].forEach((t) =>
      expect(screen.getByText(t)).toBeInTheDocument()
    );
  });

  it("only asks for the Order ID after an email is typed", async () => {
    renderTrack();
    await screen.findByText("AdvueQShop - Order Track");
    expect(screen.queryByPlaceholderText("e.g., ORD-2024-78542")).toBeNull();
    fireEvent.change(emailInput(), { target: { value: "a@b.com" } });
    expect(orderInput()).toBeInTheDocument();
  });

  it("keeps Track Order disabled until an order id is typed", async () => {
    renderTrack();
    await screen.findByText("AdvueQShop - Order Track");
    fireEvent.change(emailInput(), { target: { value: "a@b.com" } });
    expect(trackButton()).toBeDisabled();
    fireEvent.change(orderInput(), { target: { value: "ORD-9" } });
    expect(trackButton()).toBeEnabled();
  });

  it("looks the order up by order id and email for this shop", async () => {
    await track();
    expect(api.get).toHaveBeenCalledWith("/api/public/ABC123/order-status", {
      params: { orderId: "ORD-9", email: "asha@example.com" },
    });
  });

  it("shows 'Tracking...' and disables the button while looking up", async () => {
    orderResult = () => new Promise(() => {});
    renderTrack();
    fireEvent.change(await screen.findByPlaceholderText("Enter your email address"), { target: { value: "a@b.com" } });
    fireEvent.change(orderInput(), { target: { value: "ORD-9" } });
    fireEvent.click(trackButton());
    const btn = await screen.findByRole("button", { name: /Tracking/ });
    expect(btn).toBeDisabled();
  });

  it("shows an error when the order is not found and hides old results", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    await track();
    orderResult = () => Promise.reject(new Error("404"));
    fireEvent.change(orderInput(), { target: { value: "WRONG" } });
    fireEvent.click(trackButton());
    expect(await screen.findByText("Order not found. Please check details.")).toBeInTheDocument();
    expect(screen.queryByText("Order Details")).toBeNull();
    err.mockRestore();
  });

  it("clears the error on the next lookup", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    orderResult = () => Promise.reject(new Error("404"));
    renderTrack();
    fireEvent.change(await screen.findByPlaceholderText("Enter your email address"), { target: { value: "a@b.com" } });
    fireEvent.change(orderInput(), { target: { value: "X" } });
    fireEvent.click(trackButton());
    await screen.findByText("Order not found. Please check details.");
    orderResult = () => Promise.resolve({ data: makeOrder() });
    fireEvent.click(trackButton());
    await screen.findByText("Order Details");
    expect(screen.queryByText("Order not found. Please check details.")).toBeNull();
    err.mockRestore();
  });
});

/* ------------------------------------------------------------------ */
describe("OrderTrackPage - order details", () => {
  it("shows order id, shop, total, dates and status", async () => {
    await track(makeOrder({ status: "OUT_FOR_DELIVERY" }));
    const d = within(screen.getByText("Order Details").closest("section"));
    expect(d.getByText("Order ID").nextElementSibling).toHaveTextContent("ORD-9");
    expect(d.getByText("Shop").nextElementSibling).toHaveTextContent("My Cool Shop");
    expect(d.getByText("Total Amount").nextElementSibling).toHaveTextContent("₹1,230");
    expect(d.getByText("Order Date").nextElementSibling).toHaveTextContent(/Mar 2025/);
    expect(d.getByText("Last Updated").nextElementSibling).toHaveTextContent(/Mar 2025/);
    expect(screen.getByText("OUT FOR DELIVERY")).toBeInTheDocument();
  });

  it("shows '-' for a missing date", async () => {
    await track(makeOrder({ lastUpdated: null }));
    expect(screen.getByText("Last Updated").nextElementSibling).toHaveTextContent("-");
  });

  it("shows the progress stepper heading", async () => {
    await track();
    expect(screen.getByText("Shipment Progress")).toBeInTheDocument();
  });
});

describe("StatusBadge and OrderDetail helpers", () => {
  it.each([
    ["NEW", "bg-blue-100"],
    ["PAID", "bg-emerald-100"],
    ["OUT_FOR_DELIVERY", "bg-amber-100"],
    ["COMPLETED", "bg-emerald-100"],
    ["CANCELLED", "bg-red-100"],
    ["REFUNDED", "bg-gray-100"],
    ["SOMETHING_NEW", "bg-muted"],
  ])("%s badge uses %s", (status, cls) => {
    render(<StatusBadge status={status} />);
    expect(screen.getByText(status.replace(/_/g, " ")).className).toContain(cls);
  });

  it("OrderDetail shows a label and value, optionally highlighted", () => {
    const { rerender } = render(<OrderDetail label="Total" value="₹5" />);
    expect(screen.getByText("Total")).toBeInTheDocument();
    expect(screen.getByText("₹5").className).not.toContain("text-xl");
    rerender(<OrderDetail label="Total" value="₹5" highlight />);
    expect(screen.getByText("₹5").className).toContain("text-xl");
  });
});

/* ------------------------------------------------------------------ */
describe("OrderStatusStepper", () => {
  const currentLabel = () => screen.getAllByText("Current");

  it.each([
    ["NEW", "Order Placed"],
    ["PAID", "Payment Done"],
    ["CONFIRMED", "Confirmed"],
    ["OUT_FOR_DELIVERY", "Out for Delivery"],
    ["COMPLETED", "Delivered"],
  ])("%s marks '%s' as the current step", (status, label) => {
    render(<OrderStatusStepper status={status} />);
    // every step is drawn twice (desktop and mobile layouts)
    expect(currentLabel()).toHaveLength(2);
    const current = currentLabel()[0].parentElement;
    expect(current).toHaveTextContent(label);
  });

  it("marks earlier steps as done with a tick", () => {
    const { container } = render(<OrderStatusStepper status="CONFIRMED" />);
    expect(container.querySelectorAll("svg.lucide-check")).toHaveLength(4); // 2 steps x 2 layouts
  });

  it("shows no current step for an unknown status", () => {
    render(<OrderStatusStepper status="WEIRD" />);
    expect(screen.queryByText("Current")).toBeNull();
  });

  it("shows a cancelled message", () => {
    render(<OrderStatusStepper status="CANCELLED" />);
    expect(screen.getByText("Order Cancelled")).toBeInTheDocument();
    expect(screen.queryByText("Order Placed")).toBeNull();
  });

  it("shows a refunded message", () => {
    render(<OrderStatusStepper status="REFUNDED" />);
    expect(screen.getByText("Order Refunded")).toBeInTheDocument();
    expect(screen.getByText("Your refund has been processed")).toBeInTheDocument();
  });

  it("explains the current step on mobile", () => {
    render(<OrderStatusStepper status="NEW" />);
    expect(screen.getByText("Your order is being processed")).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("OrderTrackPage - pending UPI payment", () => {
  const upiOrder = (over) => makeOrder({ paymentMode: "UPI", status: "NEW", ...over });

  it("is offered only for a new UPI order", async () => {
    await track(upiOrder());
    expect(screen.getByText("Complete Payment")).toBeInTheDocument();
  });

  it.each([
    ["COD order", { paymentMode: "COD", status: "NEW" }],
    ["paid UPI order", { paymentMode: "UPI", status: "PAID" }],
  ])("is not offered for a %s", async (_n, over) => {
    await track(makeOrder(over));
    expect(screen.queryByText("Complete Payment")).toBeNull();
  });

  it("fetches a UPI link and shows payee, amount and QR", async () => {
    await track(upiOrder());
    fireEvent.click(screen.getByRole("button", { name: "Get UPI Payment Link" }));
    expect(await screen.findByText("shop@upi")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("api/public/ABC123/order/ORD-9/pay-upi");
    expect(screen.getByText("₹230")).toBeInTheDocument();
    expect(screen.getByTestId("qr")).toHaveAttribute("data-value", UPI_LINK);
    expect(screen.getByText("QR expires in 0:30")).toBeInTheDocument();
  });

  it("shows an error when the link cannot be created", async () => {
    await track(upiOrder());
    payLinkResult = () => Promise.reject(new Error("500"));
    fireEvent.click(screen.getByRole("button", { name: "Get UPI Payment Link" }));
    expect(await screen.findByText("Failed to generate UPI payment link. Please try again.")).toBeInTheDocument();
  });

  it("shows 'Generating UPI Link…' while waiting", async () => {
    await track(upiOrder());
    payLinkResult = () => new Promise(() => {});
    fireEvent.click(screen.getByRole("button", { name: "Get UPI Payment Link" }));
    const btn = await screen.findByRole("button", { name: /Generating UPI Link/ });
    expect(btn).toBeDisabled();
  });

  describe("QR countdown", () => {
    beforeEach(() => vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] }));
    afterEach(() => vi.useRealTimers());

    it("counts down and expires after 30 seconds", async () => {
      await track(upiOrder());
      fireEvent.click(screen.getByRole("button", { name: "Get UPI Payment Link" }));
      await screen.findByText("QR expires in 0:30");
      act(() => vi.advanceTimersByTime(5000));
      expect(screen.getByText("QR expires in 0:25")).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(25000));
      expect(screen.getByText("QR expired. Please generate a new one.")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Generate New UPI Link" })).toBeInTheDocument();
    });

    // FIXED (was a known issue): if the server returns the same link again, the countdown never restarts (it only restarts when the link text changes).
    it("restarts the countdown when a new link is generated after expiry", async () => {
      await track(upiOrder());
      fireEvent.click(screen.getByRole("button", { name: "Get UPI Payment Link" }));
      await screen.findByText("QR expires in 0:30");
      act(() => vi.advanceTimersByTime(30000));
      fireEvent.click(screen.getByRole("button", { name: "Generate New UPI Link" }));
      await waitFor(() => expect(screen.getByText("QR expires in 0:30")).toBeInTheDocument(), { timeout: 300 });
    });
  });

  it("shows the upload area and keeps Confirm disabled until a file is chosen", async () => {
    await track(upiOrder());
    expect(screen.getByText("Drag & Drop Payment Screenshot")).toBeInTheDocument();
    expect(screen.getByText("PNG or JPG up to 2MB")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirm Payment" })).toBeDisabled();
  });

  it("shows a preview after choosing a screenshot and enables Confirm", async () => {
    await track(upiOrder());
    const file = new File(["x"], "proof.png", { type: "image/png" });
    fireEvent.change(document.getElementById("upi-upload"), { target: { files: [file] } });
    expect(await screen.findByAltText("UPI Screenshot")).toBeInTheDocument();
    expect(screen.getByText("Screenshot Ready")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirm Payment" })).toBeEnabled();
  });

  it("accepts a dropped screenshot", async () => {
    await track(upiOrder());
    const file = new File(["x"], "proof.png", { type: "image/png" });
    fireEvent.drop(document.querySelector('label[for="upi-upload"]'), { dataTransfer: { files: [file] } });
    expect(await screen.findByText("Screenshot Ready")).toBeInTheDocument();
  });

  it("uploads the screenshot for the order and tells the customer", async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await track(upiOrder());
    const file = new File(["x"], "proof.png", { type: "image/png" });
    fireEvent.change(document.getElementById("upi-upload"), { target: { files: [file] } });
    await screen.findByText("Screenshot Ready");
    fireEvent.click(screen.getByRole("button", { name: "Confirm Payment" }));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Payment screenshot uploaded successfully"));
    const [url, body, config] = api.post.mock.calls[0];
    expect(url).toBe("/api/public/ABC123/order/ORD-9/confirm-payment");
    expect(body.get("screenshot")).toBe(file);
    expect(config.headers["Content-Type"]).toBe("multipart/form-data");
  });

  it("tells the customer when the upload fails", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.post.mockRejectedValueOnce(new Error("500"));
    await track(upiOrder());
    fireEvent.change(document.getElementById("upi-upload"), { target: { files: [new File(["x"], "p.png", { type: "image/png" })] } });
    await screen.findByText("Screenshot Ready");
    fireEvent.click(screen.getByRole("button", { name: "Confirm Payment" }));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Failed to upload screenshot"));
    err.mockRestore();
  });

  it("offers Pay Now only on a phone once a link exists", async () => {
    const ua = navigator.userAgent;
    Object.defineProperty(navigator, "userAgent", { value: "Mozilla/5.0 (Linux; Android 14)", configurable: true });
    await track(upiOrder());
    expect(screen.queryByText("Pay Now via UPI")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Get UPI Payment Link" }));
    expect(await screen.findByText("Pay Now via UPI")).toBeInTheDocument();
    Object.defineProperty(navigator, "userAgent", { value: ua, configurable: true });
  });
});

/* ------------------------------------------------------------------ */
describe("OrderTrackPage - cancelling an order", () => {
  const reason = (text) => fireEvent.change(screen.getByPlaceholderText("Please provide a reason for cancellation..."), { target: { value: text } });

  it.each(["NEW", "PAID", "CONFIRMED", "OUT_FOR_DELIVERY"])("is offered for a %s order", async (status) => {
    await track(makeOrder({ status }));
    expect(screen.getByText("Cancel Order")).toBeInTheDocument();
  });

  it.each(["COMPLETED", "CANCELLED", "REFUNDED"])("is not offered for a %s order", async (status) => {
    await track(makeOrder({ status }));
    expect(screen.queryByText("Cancel Order")).toBeNull();
  });

  // FIXED: the cancellation is only a request, so the order keeps its status and a notice is shown
  it("sends the email and reason, then shows that the cancellation was requested", async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await track();
    reason("Ordered by mistake");
    fireEvent.click(screen.getByRole("button", { name: "Request Cancellation" }));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Cancellation request submitted"));
    expect(api.patch).toHaveBeenCalledWith("/api/public/ABC123/ORD-9/cancel", {
      email: "asha@example.com",
      reason: "Ordered by mistake",
    });
    expect(await screen.findByText(/Cancellation requested\. The shop owner will review/)).toBeInTheDocument();
    expect(screen.queryByText("Order Cancelled")).toBeNull();
    expect(screen.queryByRole("button", { name: "Request Cancellation" })).toBeNull();
  });

  it("does nothing when the reason is empty or only spaces", async () => {
    await track();
    reason("   ");
    fireEvent.click(screen.getByRole("button", { name: "Request Cancellation" }));
    await act(async () => {});
    expect(api.patch).not.toHaveBeenCalled();
    expect(window.alert).not.toHaveBeenCalled();
  });

  it("tells the customer when the cancellation fails and keeps the order status", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.patch.mockRejectedValueOnce(new Error("409"));
    await track();
    reason("Changed my mind");
    fireEvent.click(screen.getByRole("button", { name: "Request Cancellation" }));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Unable to cancel order"));
    expect(screen.queryByText("Order Cancelled")).toBeNull();
    err.mockRestore();
  });

  // FIXED (was a known issue): a cancellation is only a request, but the page immediately shows the order as CANCELLED.
  it("keeps the status until the shop owner accepts the cancellation", async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await track();
    reason("x");
    fireEvent.click(screen.getByRole("button", { name: "Request Cancellation" }));
    await waitFor(() => expect(window.alert).toHaveBeenCalled());
    expect(screen.queryByText("Order Cancelled")).toBeNull();
  });
});

/* ------------------------------------------------------------------ */
describe("OrderTrackPage - FAQ", () => {
  it("lists seven questions with answers hidden", async () => {
    renderTrack();
    await screen.findByText("Frequently Asked Questions");
    const faq = screen.getByText("Frequently Asked Questions").closest("section");
    expect(within(faq).getAllByRole("button")).toHaveLength(7);
    expect(screen.queryByText(/Enter your Order ID and registered email address in the tracking section/)).toBeNull();
  });

  it("opens an answer on click, closes it on a second click and keeps one open at a time", async () => {
    renderTrack();
    await screen.findByText("Frequently Asked Questions");
    fireEvent.click(screen.getByText("How can I track my order status?"));
    expect(screen.getByText(/Enter your Order ID and registered email address in the tracking section/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Where can I find my Order ID?"));
    expect(screen.queryByText(/Enter your Order ID and registered email address in the tracking section/)).toBeNull();
    expect(screen.getByText(/Your Order ID is available in the order confirmation email/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Where can I find my Order ID?"));
    expect(screen.queryByText(/Your Order ID is available/)).toBeNull();
  });
});

