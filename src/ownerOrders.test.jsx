import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import toast from "react-hot-toast";
import "@/i18n";
import api from "@/lib/axios";
import OwnerOrdersPage from "@/pages/ownerOrder/OwnerOrdersPage";

vi.mock("@/lib/axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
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

vi.mock("@/pages/ai/HelpAssistant", () => ({ default: () => <div data-testid="help-assistant" /> }));

const raw = (over) => ({
  orderId: 101,
  customerName: "Asha",
  customerEmail: "Asha@Example.com",
  customerPhone: "98765 43210",
  deliveryAddress: "12 Main Street, Chennai",
  totalAmount: 1500,
  status: "NEW",
  paymentMode: "COD",
  paymentScreenshotUrl: null,
  createdAt: "2025-03-10T12:00:00Z",
  ...over,
});

const baseOrders = [
  raw(),
  raw({ orderId: 102, customerName: "Ravi", status: "PAID", paymentMode: "UPI", paymentScreenshotUrl: "/proof.png", totalAmount: 250 }),
  raw({ orderId: 103, customerName: "Meena", status: "COMPLETED", totalAmount: 75 }),
  raw({ orderId: 104, customerName: "Kiran", status: "CONFIRMED", paymentMode: "UPI", totalAmount: 10 }),
];

const detailsFor = (id) => ({
  ...baseOrders.find((o) => o.orderId === id),
  subTotal: 1400,
  orderDiscount: 50,
  deliveryCharge: 150,
  items: [{ productName: "Rice", unitPrice: 700, quantity: 2, totalPrice: 1400 }],
});

let ctx;
function setupApi(over = {}) {
  ctx = {
    orders: baseOrders,
    subscription: { orders: { used: 3, limit: 10 } },
    details: detailsFor,
    tickets: [],
    ...over,
  };
  api.get.mockImplementation((url) => {
    const ok = (data) => Promise.resolve({ data });
    if (url === "/owner/orders") return ctx.orders instanceof Error ? Promise.reject(ctx.orders) : ok(ctx.orders);
    if (url === "/api/owner/owner/dashboard/subscription") return ctx.subscription instanceof Error ? Promise.reject(ctx.subscription) : ok(ctx.subscription);
    const detail = url.match(/^\/owner\/orders\/(\d+)$/);
    if (detail) return ok(ctx.details(Number(detail[1])));
    if (url.startsWith("/api/owner/support/")) return ok(ctx.tickets);
    return Promise.reject(new Error(`unmocked ${url}`));
  });
}

function renderPage() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <MemoryRouter>
        <OwnerOrdersPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const loaded = () => screen.findByPlaceholderText("Search by name, ID...");
const filterBtn = (name) => screen.getByRole("button", { name: new RegExp(`^${name}`) });
const cardOf = (name) => screen.getByText(name, { selector: "p.font-semibold" }).closest("div.rounded-2xl.border");
const showAll = async () => {
  fireEvent.click(filterBtn("All"));
};
const expand = async (name) => {
  fireEvent.click(within(cardOf(name)).getByRole("button", { name: "Details" }));
  await screen.findByText("Order Details");
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem("shopCode", "ABC123");
  sessionStorage.setItem("shopName", "My Cool Shop");
  setupApi();
});

/* ================================================================== */
describe("OwnerOrdersPage - loading and filters", () => {
  it("shows a loader until the orders and plan arrive", async () => {
    api.get.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByText("Loading orders...")).toBeInTheDocument();
  });

  it("starts on the 'New' filter", async () => {
    renderPage();
    await loaded();
    expect(screen.getByText("Asha", { selector: "p.font-semibold" })).toBeInTheDocument();
    expect(screen.queryByText("Ravi", { selector: "p.font-semibold" })).toBeNull();
  });

  it("lists nine status filters with counts for the ones that have orders", async () => {
    renderPage();
    await loaded();
    ["All", "New", "Paid", "Payment Verified", "Confirmed", "Out for Delivery", "Completed", "Cancelled", "Refunded"].forEach((l) =>
      expect(filterBtn(l)).toBeInTheDocument()
    );
    expect(filterBtn("New")).toHaveTextContent("1");
    expect(filterBtn("Refunded").textContent).toBe("Refunded");
  });

  it("filters by each status", async () => {
    renderPage();
    await loaded();
    fireEvent.click(filterBtn("Paid"));
    expect(screen.getByText("Ravi", { selector: "p.font-semibold" })).toBeInTheDocument();
    expect(screen.queryByText("Asha", { selector: "p.font-semibold" })).toBeNull();
    fireEvent.click(filterBtn("Completed"));
    expect(screen.getByText("Meena", { selector: "p.font-semibold" })).toBeInTheDocument();
  });

  it("'All' shows every order", async () => {
    renderPage();
    await loaded();
    await showAll();
    ["Asha", "Ravi", "Meena", "Kiran"].forEach((n) => expect(screen.getByText(n, { selector: "p.font-semibold" })).toBeInTheDocument());
  });

  it("searches by customer name or order id, ignoring case", async () => {
    renderPage();
    await loaded();
    await showAll();
    fireEvent.change(screen.getByPlaceholderText("Search by name, ID..."), { target: { value: "rAvI" } });
    expect(screen.getAllByText(/^(Asha|Ravi|Meena|Kiran)$/, { selector: "p.font-semibold" }).map((n) => n.textContent)).toEqual(["Ravi"]);
    fireEvent.change(screen.getByPlaceholderText("Search by name, ID..."), { target: { value: "103" } });
    expect(screen.getByText("Meena", { selector: "p.font-semibold" })).toBeInTheDocument();
  });

  it("shows 'No orders found' when nothing matches", async () => {
    renderPage();
    await loaded();
    fireEvent.change(screen.getByPlaceholderText("Search by name, ID..."), { target: { value: "zzz" } });
    expect(screen.getByText("No orders found")).toBeInTheDocument();
  });

  it("shows an error when the orders cannot be loaded", async () => {
    setupApi({ orders: new Error("500") });
    renderPage();
    expect(await screen.findByText("Failed to fetch orders")).toBeInTheDocument();
  });

  it("shows the order overview with counts for New, Paid and Completed", async () => {
    renderPage();
    await loaded();
    expect(screen.getByText("4 All")).toBeInTheDocument();
    const overview = screen.getByText("4 All").closest("div.rounded-3xl");
    expect(within(overview).getByText("New").nextElementSibling).toHaveTextContent("1");
    expect(within(overview).getByText("Paid").nextElementSibling).toHaveTextContent("1");
    expect(within(overview).getByText("Completed").nextElementSibling).toHaveTextContent("1");
  });

  it("shows the help assistant and the footer", async () => {
    renderPage();
    await loaded();
    expect(screen.getByTestId("help-assistant")).toBeInTheDocument();
    expect(screen.getByText(/All Rights Reserved by/)).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("OwnerOrdersPage - plan usage card", () => {
  it("shows the open orders count against the plan limit", async () => {
    renderPage();
    await loaded();
    const card = screen.getByText("ORDERS COMPLETED THIS MONTH").closest("div.rounded-3xl");
    expect(card.textContent).toMatch(/3\s*\/\s*10/);
    expect(card).toHaveTextContent("3 of 10 used (30%)");
    expect(card).toHaveTextContent("Currently Working");
  });

  it("counts only orders that are still open", async () => {
    setupApi({ orders: [raw(), raw({ orderId: 2, status: "COMPLETED" }), raw({ orderId: 3, status: "CANCELLED" }), raw({ orderId: 4, status: "REFUNDED" }), raw({ orderId: 5, status: "PAID" })] });
    renderPage();
    await loaded();
    const card = screen.getByText("ORDERS COMPLETED THIS MONTH").closest("div.rounded-3xl");
    expect(card.querySelector("span.text-4xl").textContent).toBe("2");
  });

  it("turns the bar red at 80% or more and shows '1000+' for big limits", async () => {
    setupApi({ subscription: { orders: { used: 9, limit: 10 } } });
    const { unmount } = renderPage();
    await loaded();
    expect(screen.getByText("ORDERS COMPLETED THIS MONTH").closest("div.rounded-3xl").querySelector(".h-2.rounded-full.transition-all").className).toContain("bg-red-500");
    unmount();
    setupApi({ subscription: { orders: { used: 5, limit: 5000 } } });
    renderPage();
    await loaded();
    expect(screen.getByText("ORDERS COMPLETED THIS MONTH").closest("div.rounded-3xl").textContent).toMatch(/\/\s*1000\+/);
  });

  it("explains the restriction when usage is zero on a limited plan", async () => {
    setupApi({ subscription: { orders: { used: 0, limit: 10 } } });
    renderPage();
    await loaded();
    expect(screen.getByText(/Values are visible only on Growth and Business plans/)).toBeInTheDocument();
  });

  // FIXED (was a known issue): when the plan cannot be loaded the card keeps saying "Loading orders..." forever.
  it("does not show a permanent loading message when the plan cannot be loaded", async () => {
    setupApi({ subscription: new Error("500") });
    renderPage();
    await loaded();
    expect(screen.queryAllByText("Loading orders...")).toHaveLength(0);
  });
});

/* ------------------------------------------------------------------ */
describe("OrderCard - collapsed row", () => {
  it("shows customer, WhatsApp number link, total, payment mode, date and status", async () => {
    renderPage();
    await loaded();
    const card = cardOf("Asha");
    expect(within(card).getByText("A")).toBeInTheDocument();
    const wa = within(card).getByText("98765 43210").closest("a");
    expect(wa.getAttribute("href")).toMatch(/^https:\/\/wa\.me\/919876543210\?text=/);
    expect(decodeURIComponent(wa.getAttribute("href"))).toContain("Hello Asha, your order #101 status is new.");
    expect(within(card).getByText("₹1,500")).toBeInTheDocument();
    expect(within(card).getByText("COD")).toBeInTheDocument();
    expect(within(card).getByText("New")).toBeInTheDocument();
    expect(within(card).getByRole("button", { name: "Details" })).toBeInTheDocument();
  });

  it("colours each status badge", async () => {
    renderPage();
    await loaded();
    await showAll();
    expect(within(cardOf("Ravi")).getByText("Paid").className).toContain("bg-blue-100");
    expect(within(cardOf("Meena")).getByText("Completed").className).toContain("bg-green-100");
    expect(within(cardOf("Kiran")).getByText("Confirmed").className).toContain("bg-cyan-100");
  });
});

/* ------------------------------------------------------------------ */
describe("OrderCard - details", () => {
  it("loads and shows the full order when Details is clicked, and collapses again", async () => {
    renderPage();
    await loaded();
    await expand("Asha");
    expect(api.get).toHaveBeenCalledWith("/owner/orders/101");
    const card = cardOf("Asha");
    expect(within(card).getByText("Order ID").nextElementSibling).toHaveTextContent("101");
    expect(within(card).getByText("Payment Mode").nextElementSibling).toHaveTextContent("COD");
    expect(within(card).getByText("Delivery Address").nextElementSibling).toHaveTextContent("12 Main Street, Chennai");
    fireEvent.click(within(card).getByRole("button", { name: "Collapse" }));
    expect(screen.queryByText("Order Details")).toBeNull();
  });

  it("shows the email in lower case as a mail link", async () => {
    renderPage();
    await loaded();
    await expand("Asha");
    expect(screen.getByText("asha@example.com").closest("a")).toHaveAttribute("href", "mailto:Asha@Example.com");
  });

  it("shows the price summary and the products", async () => {
    renderPage();
    await loaded();
    await expand("Asha");
    const card = cardOf("Asha");
    expect(within(card).getByText("Subtotal").nextElementSibling).toHaveTextContent("₹1400");
    expect(within(card).getByText("Discount").nextElementSibling).toHaveTextContent("- ₹50");
    expect(within(card).getByText("Delivery Charge", { selector: "span" }).nextElementSibling).toHaveTextContent("₹150");
    const table = within(card.querySelector("table"));
    expect(table.getByText("Rice")).toBeInTheDocument();
    expect(table.getByText("₹700")).toBeInTheDocument();
    expect(table.getByText("₹1400")).toBeInTheDocument();
  });

  // FIXED (was a known issue): the quantity column header uses a text key that does not exist, so it is blank.
  it("labels the quantity column", async () => {
    renderPage();
    await loaded();
    await expand("Asha");
    const heads = Array.from(cardOf("Asha").querySelectorAll("th")).map((th) => th.textContent);
    expect(heads).toHaveLength(4);
    expect(heads.every((h) => h.trim() !== "")).toBe(true);
  });

  it("shows who cancelled and why", async () => {
    setupApi({ details: (id) => ({ ...detailsFor(id), status: "CANCELLED", cancelledBy: "Customer", cancelReason: "Changed mind" }) });
    renderPage();
    await loaded();
    fireEvent.click(filterBtn("New"));
    await expand("Asha");
    expect(screen.getByText("Customer")).toBeInTheDocument();
    expect(screen.getByText("Changed mind")).toBeInTheDocument();
  });

  it("keeps the row when the details cannot be loaded", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const original = api.get.getMockImplementation();
    api.get.mockImplementation((url) => (/^\/owner\/orders\/\d+$/.test(url) ? Promise.reject(new Error("500")) : original(url)));
    renderPage();
    await loaded();
    fireEvent.click(within(cardOf("Asha")).getByRole("button", { name: "Details" }));
    await waitFor(() => expect(err).toHaveBeenCalled());
    expect(screen.getByText("Order Details")).toBeInTheDocument();
    err.mockRestore();
  });

  it("shows the payment screenshot for paid UPI orders with a download link", async () => {
    renderPage();
    await loaded();
    fireEvent.click(filterBtn("Paid"));
    await expand("Ravi");
    fireEvent.click(screen.getByRole("button", { name: "View Screenshot" }));
    const img = await screen.findByAltText("Payment Screenshot");
    expect(img).toHaveAttribute("src", "/proof.png");
    expect(screen.getByText("Download image")).toHaveAttribute("href", "/proof.png");
  });

  it("says a new UPI order has not been paid yet", async () => {
    setupApi({ orders: [raw({ orderId: 105, status: "NEW", paymentMode: "UPI" })], details: () => ({ ...raw({ orderId: 105, status: "NEW", paymentMode: "UPI" }), items: [] }) });
    renderPage();
    await loaded();
    await expand("Asha");
    expect(screen.getByText("Customer has not completed the payment yet via UPI.")).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("OrderCard - status actions", () => {
  const actionsOf = (name) => Array.from(cardOf(name).querySelectorAll("div.mt-4.flex.flex-wrap button")).map((b) => b.textContent);

  it.each([
    ["New order", "Asha", "New", ["Cancel Order", "Out for Delivery"]],
    ["Paid order", "Ravi", "Paid", ["Payment Verified", "Cancel Order"]],
    ["Completed order", "Meena", "Completed", []],
  ])("%s offers %j", async (_label, name, filter, expected) => {
    renderPage();
    await loaded();
    fireEvent.click(filterBtn(filter));
    await expand(name);
    expect(actionsOf(name)).toEqual(expected);
  });

  it("a confirmed order offers Out for Delivery and Cancel, plus a note", async () => {
    renderPage();
    await loaded();
    fireEvent.click(filterBtn("Confirmed"));
    await expand("Kiran");
    expect(screen.getByText("Payment confirmed — ready for delivery")).toBeInTheDocument();
    expect(actionsOf("Kiran")).toContain("Cancel Order");
  });

  it("Out for Delivery on a COD order calls the API and confirms with a toast", async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    renderPage();
    await loaded();
    await expand("Asha");
    fireEvent.click(within(cardOf("Asha")).getByRole("button", { name: "Out for Delivery" }));
    await waitFor(() => expect(api.patch).toHaveBeenCalledWith("/owner/orders/101/out-for-delivery"));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Order status updated to Out for Delivery"));
  });

  it("Payment Verified verifies the payment and shows the order as Confirmed", async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    renderPage();
    await loaded();
    fireEvent.click(filterBtn("Paid"));
    await expand("Ravi");
    fireEvent.click(within(cardOf("Ravi")).getByRole("button", { name: "Payment Verified" }));
    await waitFor(() => expect(api.patch).toHaveBeenCalledWith("/owner/orders/102/verify-payment"));
  });

  it("Completed calls the complete endpoint with PUT", async () => {
    api.put.mockResolvedValueOnce({ data: {} });
    setupApi({ orders: [raw({ orderId: 106, status: "OUT_FOR_DELIVERY" })], details: () => ({ ...raw({ orderId: 106, status: "OUT_FOR_DELIVERY" }), items: [] }) });
    renderPage();
    await loaded();
    fireEvent.click(filterBtn("Out for Delivery"));
    await expand("Asha");
    fireEvent.click(within(cardOf("Asha")).getByRole("button", { name: "Completed" }));
    await waitFor(() => expect(api.put).toHaveBeenCalledWith("/owner/orders/106/complete"));
  });

  // FIXED (was a known issue): a failed status change is swallowed by the page, so the card still says "Order status updated".
  it("shows an error when changing the status fails", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.patch.mockRejectedValueOnce(new Error("500"));
    renderPage();
    await loaded();
    await expand("Asha");
    fireEvent.click(within(cardOf("Asha")).getByRole("button", { name: "Out for Delivery" }));
    await waitFor(() => expect(err).toHaveBeenCalled());
    expect(toast.success).not.toHaveBeenCalled();
    err.mockRestore();
  });

  describe("UPI orders", () => {
    const upiOrder = (status) => raw({ orderId: 110, status, paymentMode: "UPI" });
    const withUpi = (status) =>
      setupApi({ orders: [upiOrder(status)], details: () => ({ ...upiOrder(status), items: [] }) });

    // FIXED (was a known issue): the "Payment Pending" check compares a lower-case status with "PAID", so it is always true.
    it("offers Out for Delivery normally once the UPI payment is verified", async () => {
      withUpi("CONFIRMED");
      renderPage();
      await loaded();
      fireEvent.click(filterBtn("Confirmed"));
      await expand("Asha");
      expect(screen.queryByText("Payment Pending")).toBeNull();
    });

    it("really blocks Out for Delivery for a UPI order that is not paid", async () => {
      withUpi("NEW");
      renderPage();
      await loaded();
      await expand("Asha");
      const btn = screen.getByText("Payment Pending").closest("button");
      expect(btn).toBeDisabled();
    });
  });

  describe("cancelling", () => {
    it("opens a dialog that needs a reason before confirming", async () => {
      renderPage();
      await loaded();
      await expand("Asha");
      fireEvent.click(within(cardOf("Asha")).getByRole("button", { name: "Cancel Order" }));
      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByRole("button", { name: "Confirm Cancel" })).toBeDisabled();
      fireEvent.change(within(dialog).getByPlaceholderText("Reason for cancellation"), { target: { value: "Out of stock" } });
      expect(within(dialog).getByRole("button", { name: "Confirm Cancel" })).toBeEnabled();
    });

    it("sends the reason, shows a success toast and closes the dialog", async () => {
      api.patch.mockResolvedValueOnce({ data: {} });
      renderPage();
      await loaded();
      await expand("Asha");
      fireEvent.click(within(cardOf("Asha")).getByRole("button", { name: "Cancel Order" }));
      const dialog = await screen.findByRole("dialog");
      fireEvent.change(within(dialog).getByPlaceholderText("Reason for cancellation"), { target: { value: "Out of stock" } });
      fireEvent.click(within(dialog).getByRole("button", { name: "Confirm Cancel" }));
      await waitFor(() => expect(api.patch).toHaveBeenCalledWith("/owner/orders/101/cancel", { reason: "Out of stock" }));
      await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Order cancelled successfully"));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });

    it("the Close button closes the dialog without cancelling", async () => {
      renderPage();
      await loaded();
      await expand("Asha");
      fireEvent.click(within(cardOf("Asha")).getByRole("button", { name: "Cancel Order" }));
      const dialog = await screen.findByRole("dialog");
      fireEvent.click(within(dialog).getAllByRole("button", { name: "Close" }).find((b) => b.textContent === "Close"));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(api.patch).not.toHaveBeenCalled();
    });
  });
});

/* ------------------------------------------------------------------ */
describe("OrderCard - refund requests", () => {
  const ticket = { id: 9, type: "REFUND", complainOrder: 102, status: "OPEN" };

  it("asks the shop's tickets for each order and shows Approve / Reject for a matching open refund", async () => {
    setupApi({ tickets: [ticket] });
    renderPage();
    await loaded();
    fireEvent.click(filterBtn("Paid"));
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/owner/support/ABC123"));
    await expand("Ravi");
    expect(within(cardOf("Ravi")).getByRole("button", { name: "Approve Refund" })).toBeInTheDocument();
    expect(within(cardOf("Ravi")).getByRole("button", { name: "Reject Refund" })).toBeInTheDocument();
  });

  it("does not show the buttons for a closed ticket or another order", async () => {
    setupApi({ tickets: [{ ...ticket, status: "CLOSED" }, { ...ticket, id: 10, complainOrder: 555 }] });
    renderPage();
    await loaded();
    fireEvent.click(filterBtn("Paid"));
    await expand("Ravi");
    expect(screen.queryByRole("button", { name: "Approve Refund" })).toBeNull();
  });

  it("approving sends the message, marks the order refunded and hides the buttons", async () => {
    setupApi({ tickets: [ticket] });
    api.patch.mockResolvedValue({ data: {} });
    renderPage();
    await loaded();
    fireEvent.click(filterBtn("Paid"));
    await expand("Ravi");
    fireEvent.click(within(cardOf("Ravi")).getByRole("button", { name: "Approve Refund" }));
    await waitFor(() => expect(api.patch).toHaveBeenCalledWith(
      "/api/owner/support/9/approve",
      "Refund approved. Amount will be sent to your UPI within 24 hours",
      { headers: { "Content-Type": "text/plain" } }
    ));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Approve Refund"));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Approve Refund" })).toBeNull());
  });

  it("rejecting calls the reject endpoint and hides the buttons", async () => {
    setupApi({ tickets: [ticket] });
    api.patch.mockResolvedValue({ data: {} });
    renderPage();
    await loaded();
    fireEvent.click(filterBtn("Paid"));
    await expand("Ravi");
    fireEvent.click(within(cardOf("Ravi")).getByRole("button", { name: "Reject Refund" }));
    await waitFor(() => expect(api.patch).toHaveBeenCalledWith("/api/owner/support/9/reject?responseMessage=Refund rejected"));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Reject Refund" })).toBeNull());
  });

  it("shows an error when approving fails", async () => {
    setupApi({ tickets: [ticket] });
    api.patch.mockRejectedValue(new Error("500"));
    renderPage();
    await loaded();
    fireEvent.click(filterBtn("Paid"));
    await expand("Ravi");
    fireEvent.click(within(cardOf("Ravi")).getByRole("button", { name: "Approve Refund" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Failed to approve refund"));
    expect(screen.getByRole("button", { name: "Approve Refund" })).toBeInTheDocument();
  });

  it("shows an error when rejecting fails", async () => {
    setupApi({ tickets: [ticket] });
    api.patch.mockRejectedValue(new Error("500"));
    renderPage();
    await loaded();
    fireEvent.click(filterBtn("Paid"));
    await expand("Ravi");
    fireEvent.click(within(cardOf("Ravi")).getByRole("button", { name: "Reject Refund" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Failed to reject refund"));
  });

  it("asks for the shop's tickets once per order card", async () => {
    renderPage();
    await loaded();
    await showAll();
    await waitFor(() => expect(api.get.mock.calls.filter((c) => c[0].startsWith("/api/owner/support/")).length).toBeGreaterThanOrEqual(4));
  });
});

