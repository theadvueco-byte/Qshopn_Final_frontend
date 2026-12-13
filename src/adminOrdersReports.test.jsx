import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import api from "@/lib/axios";
import Orders from "@/pages/admin/Orders";
import Reports from "@/pages/admin/Reports";

vi.mock("@/lib/axios", () => ({ default: { get: vi.fn(), patch: vi.fn() } }));
vi.mock("@/components/ui/select", () => {
  const React = require("react");
  const Ctx = React.createContext(null);
  return {
    Select: ({ value, onValueChange, children }) => (
      <Ctx.Provider value={{ onValueChange }}>
        <div data-testid="select" data-value={value}>{children}</div>
      </Ctx.Provider>
    ),
    SelectTrigger: ({ children }) => <div>{children}</div>,
    SelectValue: ({ placeholder }) => <span>{placeholder}</span>,
    SelectContent: ({ children }) => <div>{children}</div>,
    SelectItem: ({ value, children }) => {
      const c = React.useContext(Ctx);
      return <button data-testid={`opt-${value}`} onClick={() => c.onValueChange(value)}>{children}</button>;
    },
  };
});

const src = (f) => fs.readFileSync(path.join(process.cwd(), "src", "pages", "admin", f), "utf8");

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(window, "alert").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

/* ================================================================== */
/* MODULE 30 - Admin orders                                            */
/* ================================================================== */
const ord = (i, over = {}) => ({
  orderId: 100 + i,
  shopName: `Shop ${i}`,
  shopCode: `SC${i}`,
  ownerName: `Owner${i}`,
  ownerPhone: `98000000${i}`,
  customerName: `Cust${i}`,
  customerPhone: `+91 97000-0000${i}`,
  paymentMode: "UPI",
  totalAmount: 100 * i,
  status: "NEW",
  createdAt: "2026-02-03T10:00:00Z",
  completedAt: null,
  ...over,
});
const orderIds = () => [...document.querySelectorAll("tbody tr td:first-child")].map((t) => t.textContent);
const stat = (t) => screen.getByText(t, { selector: "p" }).nextElementSibling.textContent;

async function renderOrders(list) {
  api.get.mockResolvedValue({ data: list });
  render(<Orders />);
  await waitFor(() => expect(screen.queryByText("Loading orders...")).toBeNull());
}

describe("Admin Orders", () => {
  it("shows Loading orders... first and asks for /admin/orders", async () => {
    api.get.mockResolvedValue({ data: [] });
    render(<Orders />);
    expect(screen.getByText("Loading orders...")).toBeInTheDocument();
    await screen.findByText("No orders found");
    expect(api.get).toHaveBeenCalledWith("/admin/orders");
  });

  it("shows the nine columns", async () => {
    await renderOrders([ord(1)]);
    ["Order", "Shop", "Owner", "Customer", "Payment", "Amount", "Status", "Created", "Completed"].forEach((h) =>
      expect(screen.getByRole("columnheader", { name: h })).toBeInTheDocument()
    );
  });

  it("shows an order's shop, owner, customer, payment, amount and dates", async () => {
    await renderOrders([ord(2, { status: "COMPLETED", completedAt: "2026-02-04T10:00:00Z" })]);
    expect(screen.getByText("#102")).toBeInTheDocument();
    expect(screen.getByText("Shop 2")).toBeInTheDocument();
    expect(screen.getByText("Code: SC2")).toBeInTheDocument();
    expect(screen.getByText("Owner2")).toBeInTheDocument();
    expect(screen.getByText("Cust2")).toBeInTheDocument();
    expect(screen.getByText("UPI", { selector: "span.rounded-full" })).toBeInTheDocument();
    expect(screen.getByText("₹200")).toBeInTheDocument();
    expect(screen.getByText(/3 Feb 2026/)).toBeInTheDocument();
    expect(screen.getByText(/4 Feb 2026/)).toBeInTheDocument();
  });

  it("shows a dash when an order is not completed yet", async () => {
    await renderOrders([ord(1)]);
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("colours the status: COMPLETED green, PROCESSING blue, CANCELLED red, others yellow", async () => {
    await renderOrders([ord(1, { status: "COMPLETED" }), ord(2, { status: "PROCESSING" }), ord(3, { status: "CANCELLED" }), ord(4, { status: "NEW" }), ord(5, { status: "REFUNDED" })]);
    expect(screen.getByText("COMPLETED", { selector: "span" })).toHaveClass("bg-green-100");
    expect(screen.getByText("PROCESSING", { selector: "span" })).toHaveClass("bg-blue-100");
    expect(screen.getByText("CANCELLED", { selector: "span" })).toHaveClass("bg-red-100");
    expect(screen.getByText("NEW", { selector: "span" })).toHaveClass("bg-yellow-100");
    expect(screen.getByText("REFUNDED", { selector: "span" })).toHaveClass("bg-yellow-100");
  });

  it("owner WhatsApp link adds +91 and a greeting with the order number", async () => {
    await renderOrders([ord(1)]);
    const a = screen.getByText("980000001").closest("a");
    expect(a.getAttribute("href")).toContain("https://wa.me/91980000001?text=");
    expect(decodeURIComponent(a.getAttribute("href"))).toContain("Hi Owner1, regarding order #101.");
  });

  // OBSERVATION: the customer link keeps only the digits of the phone and does NOT add 91, unlike the owner link.
  // A 10 digit customer number would give a link without a country code.
  it("customer WhatsApp link uses only the digits of the phone number", async () => {
    await renderOrders([ord(1)]);
    const a = screen.getByText("+91 97000-00001").closest("a");
    expect(a.getAttribute("href")).toContain("https://wa.me/919700000001?text=");
    expect(decodeURIComponent(a.getAttribute("href"))).toContain("this is Admin from Qshop regarding your order 101.");
  });

  describe("overview cards", () => {
    const mix = [ord(1, { status: "NEW" }), ord(2, { status: "NEW" }), ord(3, { status: "COMPLETED" }), ord(4, { status: "CANCELLED" }), ord(5, { status: "REFUNDED" }), ord(6, { status: "PROCESSING" })];
    it("counts total, new, completed, refunded and cancelled", async () => {
      await renderOrders(mix);
      expect(stat("Total")).toBe("6");
      expect(stat("New")).toBe("2");
      expect(stat("Completed")).toBe("1");
      expect(stat("Refunded")).toBe("1");
      expect(stat("Cancelled")).toBe("1");
    });
    // FIXED (was a known issue): the "In-Progress" card counts NEW + COMPLETED + CANCELLED + REFUNDED (5 here). It leaves out
    // PROCESSING orders and counts finished ones, so it should be NEW + PROCESSING (3 here).
    it("'In-Progress' counts only orders that are still in progress", async () => {
      await renderOrders(mix);
      expect(stat("In-Progress")).toBe("3");
    });
  });

  describe("search and filters", () => {
    const list = [
      ord(1, { paymentMode: "UPI", status: "NEW", shopName: "Green Mart", customerName: "Anu" }),
      ord(2, { paymentMode: "COD", status: "COMPLETED", shopName: "Blue Shop", customerName: "Babu" }),
      ord(3, { paymentMode: "COD", status: "CANCELLED", shopName: "Red Shop", customerName: "Chitra" }),
    ];
    it("searches by order number, shop name or customer name", async () => {
      await renderOrders(list);
      const box = screen.getByPlaceholderText("Search order, shop, or customer...");
      fireEvent.change(box, { target: { value: "102" } });
      expect(orderIds()).toEqual(["#102"]);
      fireEvent.change(box, { target: { value: "green" } });
      expect(orderIds()).toEqual(["#101"]);
      fireEvent.change(box, { target: { value: "CHITRA" } });
      expect(orderIds()).toEqual(["#103"]);
    });
    it("filters by status", async () => {
      await renderOrders(list);
      fireEvent.click(screen.getByTestId("opt-COMPLETED"));
      expect(orderIds()).toEqual(["#102"]);
      fireEvent.click(screen.getAllByTestId("opt-all")[0]);
      expect(orderIds()).toHaveLength(3);
    });
    it("filters by payment mode", async () => {
      await renderOrders(list);
      fireEvent.click(screen.getByTestId("opt-COD"));
      expect(orderIds()).toEqual(["#102", "#103"]);
      fireEvent.click(screen.getByTestId("opt-UPI"));
      expect(orderIds()).toEqual(["#101"]);
    });
    it("combines search with both filters", async () => {
      await renderOrders(list);
      fireEvent.click(screen.getByTestId("opt-COD"));
      fireEvent.click(screen.getByTestId("opt-CANCELLED"));
      expect(orderIds()).toEqual(["#103"]);
      fireEvent.change(screen.getByPlaceholderText("Search order, shop, or customer..."), { target: { value: "Babu" } });
      expect(screen.getByText("No orders found")).toBeInTheDocument();
    });
    it("offers the five statuses (no way to pick FAILED orders)", async () => {
      await renderOrders(list);
      ["NEW", "PROCESSING", "COMPLETED", "REFUNDED", "CANCELLED"].forEach((s) => expect(screen.getByTestId(`opt-${s}`)).toBeInTheDocument());
      expect(screen.queryByTestId("opt-FAILED")).toBeNull();
    });
  });

  describe("pages", () => {
    const many = Array.from({ length: 17 }, (_, i) => ord(i + 1));
    it("shows 15 per page and the page number", async () => {
      await renderOrders(many);
      expect(orderIds()).toHaveLength(15);
      expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Prev" })).toBeDisabled();
      fireEvent.click(screen.getByRole("button", { name: "Next" }));
      expect(orderIds()).toEqual(["#116", "#117"]);
      expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    });
    it("goes back to page 1 when a filter changes", async () => {
      await renderOrders(many);
      fireEvent.click(screen.getByRole("button", { name: "Next" }));
      fireEvent.click(screen.getByTestId("opt-UPI"));
      await waitFor(() => expect(screen.getByText("Page 1 of 2")).toBeInTheDocument());
    });
    it("says 'Page 1 of 1' when there is nothing", async () => {
      await renderOrders([]);
      expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
    });
    // FIXED (was a known issue): with no orders the Next button is still enabled (page 1 is not equal to 0 pages).
    it("disables Next when there are no orders", async () => {
      await renderOrders([]);
      expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    });
  });

  it("shows 'No orders found' and logs when the request fails", async () => {
    api.get.mockRejectedValue(new Error("x"));
    render(<Orders />);
    expect(await screen.findByText("No orders found")).toBeInTheDocument();
    expect(console.error).toHaveBeenCalled();
  });

  it("has no buttons that change an order (read-only)", async () => {
    await renderOrders([ord(1)]);
    expect(within(document.querySelector("tbody")).queryAllByRole("button")).toHaveLength(0);
  });
});

/* ================================================================== */
/* MODULE 31 - Reports                                                 */
/* ================================================================== */
const tk = (id, over = {}) => ({
  id,
  raisedBy: "CUSTOMER",
  senderName: `Reporter${id}`,
  senderEmail: `r${id}@x.com`,
  type: "REFUND",
  status: "OPEN",
  message: `Message ${id}`,
  createdAt: `2026-02-0${id}T10:00:00Z`,
  complainOrder: 500 + id,
  ...over,
});
const orderInfo = {
  orderId: 501,
  totalAmount: 750,
  paymentMode: "UPI",
  status: "NEW",
  customerName: "anu kumar",
  customerPhone: "9700000001",
  shopName: "Green Mart",
  ownerName: "Ravi",
  ownerPhone: "9800000001",
  shopCode: "GM1",
};
function setupReports(list, order = orderInfo) {
  api.get.mockImplementation((url) => {
    if (url === "/api/admin/support") return Promise.resolve({ data: list });
    if (url.startsWith("/admin/orders/")) return order instanceof Error ? Promise.reject(order) : Promise.resolve({ data: order });
    return Promise.resolve({ data: {} });
  });
}
const tickets = () => [...document.querySelectorAll("tbody tr td:first-child")].map((t) => t.textContent).filter((t) => t.startsWith("#TCK"));

describe("Admin Reports", () => {
  it("shows a spinner, then 'Customer Reports' from /api/admin/support", async () => {
    setupReports([tk(1)]);
    const { container } = render(<Reports />);
    expect(container.textContent).toContain("Loading reports..."); // the Qshopn logo loader
    expect(await screen.findByText("Customer Reports")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/api/admin/support");
  });

  it("lists only tickets raised by customers", async () => {
    setupReports([tk(1), tk(2, { raisedBy: "OWNER" }), tk(3)]);
    render(<Reports />);
    await screen.findByText("Customer Reports");
    expect(tickets()).toHaveLength(2);
    expect(screen.queryByText("Reporter2")).toBeNull();
  });

  it("shows ticket number, reporter, type, order, date and status", async () => {
    setupReports([tk(1), tk(2, { complainOrder: null, status: "RESOLVED" })]);
    render(<Reports />);
    await screen.findByText("Customer Reports");
    expect(screen.getByText("#TCK-1")).toBeInTheDocument();
    expect(screen.getByText("Reporter1")).toBeInTheDocument();
    expect(screen.getAllByText("REFUND")).toHaveLength(2);
    expect(screen.getByText("501")).toBeInTheDocument();
    expect(screen.getAllByText("—")).toHaveLength(1);
    expect(screen.getByText("OPEN")).toHaveClass("bg-yellow-100");
    expect(screen.getByText("RESOLVED")).toHaveClass("bg-green-100");
    expect(screen.getByText("1 Feb 2026")).toBeInTheDocument();
  });

  it("says 'No reports found' when there are none or the request fails", async () => {
    api.get.mockRejectedValue(new Error("x"));
    render(<Reports />);
    expect(await screen.findByText("No reports found")).toBeInTheDocument();
    expect(console.error).toHaveBeenCalled();
  });

  describe("search and sort", () => {
    const list = [
      tk(1, { type: "REFUND", senderName: "Anu", message: "Broken item", status: "RESOLVED" }),
      tk(2, { type: "DELIVERY", senderName: "Babu", senderEmail: "babu@mail.com", message: "Late", status: "OPEN" }),
      tk(3, { type: "OTHER", senderName: "Chitra", message: "Rude owner", status: "IN_PROGRESS" }),
    ];
    it("searches ticket id, reporter, email, type, order id and message", async () => {
      setupReports(list);
      render(<Reports />);
      await screen.findByText("Customer Reports");
      const box = screen.getByPlaceholderText("Search Ticket ID / Reporter / Email");
      const t = (v) => {
        fireEvent.change(box, { target: { value: v } });
        return tickets();
      };
      expect(t("tck-2")).toEqual(["#TCK-2"]);
      expect(t("chitra")).toEqual(["#TCK-3"]);
      expect(t("babu@mail")).toEqual(["#TCK-2"]);
      expect(t("delivery")).toEqual(["#TCK-2"]);
      expect(t("501")).toEqual(["#TCK-1"]);
      expect(t("rude")).toEqual(["#TCK-3"]);
      expect(t("zzz")).toEqual([]);
      expect(screen.getByText("No reports found")).toBeInTheDocument();
    });
    it("defaults to newest first, and can sort oldest first or by status", async () => {
      setupReports(list);
      render(<Reports />);
      await screen.findByText("Customer Reports");
      expect(tickets()).toEqual(["#TCK-3", "#TCK-2", "#TCK-1"]);
      fireEvent.click(screen.getByTestId("opt-oldest"));
      expect(tickets()).toEqual(["#TCK-1", "#TCK-2", "#TCK-3"]);
      fireEvent.click(screen.getByTestId("opt-status"));
      expect(tickets()).toEqual(["#TCK-3", "#TCK-2", "#TCK-1"]);
    });
  });

  describe("report pop-up", () => {
    it("opens with the complaint message and loads the order", async () => {
      setupReports([tk(1)]);
      render(<Reports />);
      await screen.findByText("Customer Reports");
      fireEvent.click(screen.getByRole("button", { name: "View" }));
      expect(screen.getByText("Report Ticket")).toBeInTheDocument();
      expect(screen.getByText("#TCK-1 • REFUND")).toBeInTheDocument();
      expect(screen.getByText("Message 1")).toBeInTheDocument();
      expect(screen.getByText("Fetching order details...")).toBeInTheDocument();
      await screen.findByText("Order Details");
      expect(api.get).toHaveBeenCalledWith("/admin/orders/501");
    });

    it("shows order, customer (name in capitals) and shop information", async () => {
      setupReports([tk(1)]);
      render(<Reports />);
      await screen.findByText("Customer Reports");
      fireEvent.click(screen.getByRole("button", { name: "View" }));
      await screen.findByText("Order Details");
      const v = (l) => screen.getByText(l).nextElementSibling.textContent;
      expect(v("Order ID:")).toBe("#501");
      expect(v("Total Amount:")).toBe("₹750");
      expect(v("Payment Mode:")).toBe("UPI");
      expect(v("Name:")).toBe("ANU KUMAR");
      expect(v("Phone:")).toBe("9700000001");
      expect(v("Shop Name:")).toBe("Green Mart");
      expect(v("Owner Name:")).toBe("Ravi");
      expect(v("Owner Phone:")).toBe("9800000001");
      expect(v("Shop Code:")).toBe("GM1");
      expect(screen.getByText("NEW")).toHaveClass("bg-yellow-100");
    });

    it("does not load an order when the ticket has none, and has no Deactivate button", async () => {
      setupReports([tk(1, { complainOrder: null })]);
      render(<Reports />);
      await screen.findByText("Customer Reports");
      fireEvent.click(screen.getByRole("button", { name: "View" }));
      expect(screen.getByText("Message 1")).toBeInTheDocument();
      expect(api.get).not.toHaveBeenCalledWith(expect.stringContaining("/admin/orders/"));
      expect(screen.queryByRole("button", { name: "Deactivate Shop" })).toBeNull();
    });

    it("closes with the X and with Close", async () => {
      setupReports([tk(1)]);
      render(<Reports />);
      await screen.findByText("Customer Reports");
      fireEvent.click(screen.getByRole("button", { name: "View" }));
      await screen.findByText("Order Details");
      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      expect(screen.queryByText("Report Ticket")).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "View" }));
      await screen.findByText("Order Details");
      fireEvent.click(screen.getByText("Report Ticket").closest("div.flex").querySelector("button"));
      expect(screen.queryByText("Report Ticket")).toBeNull();
    });

    it("keeps showing the complaint (no message) when the order cannot be loaded", async () => {
      setupReports([tk(1)], new Error("x"));
      render(<Reports />);
      await screen.findByText("Customer Reports");
      fireEvent.click(screen.getByRole("button", { name: "View" }));
      await waitFor(() => expect(console.error).toHaveBeenCalled());
      expect(screen.getByText("Message 1")).toBeInTheDocument();
      expect(screen.queryByText("Order Details")).toBeNull();
    });

    it("Deactivate Shop switches the shop off using the server's address, confirms and closes", async () => {
      vi.spyOn(window, "confirm").mockReturnValue(true);
      setupReports([tk(1)]);
      api.patch.mockResolvedValue({});
      render(<Reports />);
      await screen.findByText("Customer Reports");
      fireEvent.click(screen.getByRole("button", { name: "View" }));
      await screen.findByText("Order Details");
      fireEvent.click(screen.getByRole("button", { name: "Deactivate Shop" }));
      await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Shop GM1 deactivated"));
      expect(api.patch).toHaveBeenCalledWith("/admin/GM1/status", null, { params: { active: false } });
      expect(screen.queryByText("Report Ticket")).toBeNull();
    });

    // FIXED (was a known issue): Deactivate Shop switches off a shop immediately, with no "Are you sure?" question.
    it("asks for confirmation before deactivating a shop", async () => {
      setupReports([tk(1)]);
      api.patch.mockResolvedValue({});
      const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
      render(<Reports />);
      await screen.findByText("Customer Reports");
      fireEvent.click(screen.getByRole("button", { name: "View" }));
      await screen.findByText("Order Details");
      fireEvent.click(screen.getByRole("button", { name: "Deactivate Shop" }));
      expect(confirmSpy).toHaveBeenCalled();
      expect(api.patch).not.toHaveBeenCalled();
    });

    // FIXED (was a known issue): if deactivating fails there is no error handling: no message, and the request error is left uncaught.
    it("handles a failure when deactivating the shop", () => {
      const s = src("Reports.jsx");
      const fn = s.slice(s.indexOf("const deactivateShop"), s.indexOf("if(loading)"));
      expect(fn).toMatch(/catch/);
    });
  });
});

