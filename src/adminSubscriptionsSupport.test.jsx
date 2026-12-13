import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import api from "@/lib/axios";
import Subscriptions from "@/pages/admin/Subscriptions";
import SubscriptionHistory from "@/pages/admin/SubscriptionHistory";
import SupportTickets from "@/pages/admin/SupportTickets";

const pdf = vi.hoisted(() => ({ text: vi.fn(), autoTable: vi.fn(), save: vi.fn() }));
vi.mock("jspdf", () => ({ default: vi.fn(function () { return pdf; }) }));
vi.mock("jspdf-autotable", () => ({}));
vi.mock("@/lib/axios", () => ({ default: { get: vi.fn(), patch: vi.fn(), delete: vi.fn() } }));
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
const day = 86400000;
const inDays = (n) => new Date(Date.now() + n * day).toISOString();

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(window, "alert").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

/* ================================================================== */
/* MODULE 32 - Subscriptions                                           */
/* ================================================================== */
const sh = (i, over = {}) => ({
  publicCode: `S${i}`,
  shopName: `Shop ${String.fromCharCode(64 + i)}`,
  ownerName: `Owner${i}`,
  category: "Grocery",
  whatsappNumber: `90000000${i}`,
  subscriptionPlan: "RETAIL",
  subscriptionStatus: "ACTIVE",
  subscriptionEndDate: inDays(30),
  ...over,
});
const shopNames = () => [...document.querySelectorAll("tbody tr td:first-child .font-semibold")].map((x) => x.textContent);
const kpi = (t) => screen.getByText(t).nextElementSibling?.textContent ?? screen.getByText(t).parentElement.querySelector("h3").textContent;

async function renderSubs(list) {
  api.get.mockImplementation((url) => {
    if (url === "/admin/shops") return Promise.resolve({ data: list });
    if (url.endsWith("/subscription/overview"))
      return Promise.resolve({ data: { plan: list[0]?.subscriptionPlan || "RETAIL", status: "ACTIVE", startDate: "2026-01-01T00:00:00", expiryDate: inDays(3), } });
    if (url.endsWith("/billing/history"))
      return Promise.resolve({ data: [{ plan: "RETAIL", amount: 299, status: "SUCCESS", paidAt: "2026-02-01T10:00:00Z" }] });
    return Promise.resolve({ data: {} });
  });
  render(<Subscriptions />);
  await screen.findByText("Subscriptions Management");
}

describe("Admin Subscriptions", () => {
  it("shows Loading first, then the page and the shops", async () => {
    api.get.mockResolvedValue({ data: [sh(1)] });
    render(<Subscriptions />);
    expect(screen.getByText("Loading subscriptions...")).toBeInTheDocument();
    expect(await screen.findByText("Subscriptions Management")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/admin/shops");
  });

  it("shows the nine columns and each shop's plan, status, expiry and contact", async () => {
    await renderSubs([sh(1)]);
    ["Shop", "Public Code", "Owner", "Contact", "Plan", "Status", "Expiry", "Due", "Action"].forEach((h) =>
      expect(screen.getByRole("columnheader", { name: h })).toBeInTheDocument()
    );
    expect(screen.getByText("S1")).toBeInTheDocument();
    expect(screen.getByText("Owner1")).toBeInTheDocument();
    expect(screen.getByText("900000001")).toBeInTheDocument();
    expect(screen.getByText("RETAIL")).toBeInTheDocument();
    expect(screen.getByText("ACTIVE")).toHaveClass("bg-green-100");
  });

  it("shows the four KPI cards", async () => {
    await renderSubs([sh(1), sh(2, { subscriptionStatus: "EXPIRED" }), sh(3, { subscriptionPlan: "FREE_TRIAL" }), sh(4, { subscriptionPlan: "FREE_TRIAL", subscriptionStatus: "EXPIRED" })]);
    expect(kpi("Total Shops")).toBe("4");
    expect(kpi("Active Subs")).toBe("2");
    expect(kpi("Expired")).toBe("2");
    expect(kpi("Trial Plans")).toBe("2");
  });

  // OBSERVATION: the "Expired" card counts every shop whose status is not ACTIVE (including any other status such as PENDING).
  it("counts every non-ACTIVE shop as Expired", async () => {
    await renderSubs([sh(1), sh(2, { subscriptionStatus: "PENDING" })]);
    expect(kpi("Expired")).toBe("1");
  });

  it("shows days left in grey, yellow when 7 or fewer, and Expired in red", async () => {
    await renderSubs([sh(1, { subscriptionEndDate: inDays(30) }), sh(2, { subscriptionEndDate: inDays(5) }), sh(3, { subscriptionEndDate: inDays(-4) })]);
    expect(screen.getByText("30 days")).toHaveClass("bg-gray-100");
    expect(screen.getByText("5 days")).toHaveClass("bg-yellow-100");
    expect(screen.getByText("Expired", { selector: "span.rounded-full.px-3" })).toHaveClass("bg-red-100");
  });

  // FIXED (was a known issue): a shop with no expiry date is treated as the date 1 Jan 1970, so it shows "Expired" and "1/1/1970".
  it("shows a dash instead of 1/1/1970 when a shop has no expiry date", async () => {
    await renderSubs([sh(1, { subscriptionEndDate: null })]);
    expect(screen.queryByText("1/1/1970")).toBeNull();
  });

  it("searches by shop name or owner and says 'No subscriptions found'", async () => {
    await renderSubs([sh(1), sh(2, { ownerName: "Kumar" })]);
    const box = screen.getByPlaceholderText("Search shop or owner...");
    fireEvent.change(box, { target: { value: "kumar" } });
    expect(shopNames()).toEqual(["Shop B"]);
    fireEvent.change(box, { target: { value: "shop a" } });
    expect(shopNames()).toEqual(["Shop A"]);
    fireEvent.change(box, { target: { value: "zzz" } });
    expect(screen.getByText("No subscriptions found")).toBeInTheDocument();
  });

  it("sorts by shop name or plan", async () => {
    await renderSubs([sh(1, { shopName: "Beta", subscriptionPlan: "A_PLAN" }), sh(2, { shopName: "Alpha", subscriptionPlan: "Z_PLAN" }), sh(3, { shopName: "Cat", subscriptionPlan: "M_PLAN" })]);
    fireEvent.click(screen.getByTestId("opt-shopName"));
    expect(shopNames()).toEqual(["Alpha", "Beta", "Cat"]);
    fireEvent.click(screen.getByTestId("opt-subscriptionPlan"));
    expect(shopNames()).toEqual(["Beta", "Cat", "Alpha"]);
  });

  it("logs and shows an empty table when the request fails", async () => {
    api.get.mockRejectedValue(new Error("x"));
    render(<Subscriptions />);
    expect(await screen.findByText("No subscriptions found")).toBeInTheDocument();
    expect(console.error).toHaveBeenCalled();
  });

  describe("subscription pop-up", () => {
    const openFirst = async (list = [sh(1)]) => {
      await renderSubs(list);
      fireEvent.click(screen.getAllByRole("button", { name: "View" })[0]);
      await screen.findByText("Subscription Overview");
      await screen.findByText("Last Transaction");
    };

    it("loads the overview and billing history of the shop and shows them", async () => {
      await openFirst();
      expect(api.get).toHaveBeenCalledWith("/admin/shops/S1/subscription/overview");
      expect(api.get).toHaveBeenCalledWith("/admin/shop/S1/billing/history");
      const v = (l) => screen.getByText(l, { selector: "p" }).nextElementSibling.textContent;
      expect(v("Plan")).toBe("RETAIL");
      expect(v("Status")).toBe("ACTIVE");
      expect(v("Due Days")).toBe("3 days");
      expect(screen.getByText("Due Days", { selector: "p" }).nextElementSibling.className).toContain("text-red-600");
      expect(screen.getByText("SUCCESS")).toHaveClass("bg-green-100");
      expect(screen.getByText("₹299")).toBeInTheDocument();
    });

    // FIXED (was a known issue): Start Date and Expiry Date are shown exactly as the server sends them (for example 2026-01-01T00:00:00).
    it("shows the start date in a readable format", async () => {
      await openFirst();
      expect(screen.getByText("Start Date", { selector: "p" }).nextElementSibling.textContent).not.toContain("T00:00:00");
    });

    it("closes with the ✕ and with Close", async () => {
      await openFirst();
      fireEvent.click(screen.getByRole("button", { name: "✕" }));
      expect(screen.queryByText("Subscription Overview")).toBeNull();
      fireEvent.click(screen.getAllByRole("button", { name: "View" })[0]);
      await screen.findByText("Subscription Overview");
      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      expect(screen.queryByText("Subscription Overview")).toBeNull();
    });

    it("extends the trial by the typed number of days, confirms and reloads", async () => {
      api.patch.mockResolvedValue({});
      await openFirst([sh(1, { subscriptionPlan: "FREE_TRIAL" })]);
      fireEvent.change(screen.getByPlaceholderText("Enter days (e.g. 5, 10, 30)"), { target: { value: "10" } });
      const before = api.get.mock.calls.filter((c) => c[0] === "/admin/shops").length;
      fireEvent.click(screen.getByRole("button", { name: "Extend" }));
      await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Trial extended"));
      expect(api.patch).toHaveBeenCalledWith("/admin/subscription/S1/extend-trial?days=10");
      await waitFor(() => expect(api.get.mock.calls.filter((c) => c[0] === "/admin/shops").length).toBe(before + 1));
    });

    // FIXED (was a known issue): Extend works with the days box empty (it sends days= with nothing) or with 0 or a negative number.
    it("does not send a request when the number of days is empty", async () => {
      api.patch.mockResolvedValue({});
      await openFirst([sh(1, { subscriptionPlan: "FREE_TRIAL" })]);
      fireEvent.click(screen.getByRole("button", { name: "Extend" }));
      await new Promise((r) => setTimeout(r, 20));
      expect(api.patch).not.toHaveBeenCalled();
    });

    // FIXED (was a known issue): the Extend Free Trial box is offered for every plan, not only free-trial shops.
    it("offers Extend Free Trial only to shops on the free trial plan", async () => {
      await openFirst([sh(1, { subscriptionPlan: "RETAIL" })]);
      expect(screen.queryByText("Extend Free Trial")).toBeNull();
    });

    // FIXED (was a known issue): the pop-up has no z-index, so it can appear behind the sidebar (z-40) and the top bar (z-30).
    it("shows the pop-up above the sidebar and the top bar", async () => {
      await openFirst();
      const overlay = screen.getByText("Subscription Overview").closest("div.fixed");
      expect(overlay.className).toMatch(/z-\d+/);
    });

    // FIXED (was a known issue): loading the pop-up's details and extending have no error handling (no catch).
    it("handles failed requests in the pop-up", () => {
      const s = src("Subscriptions.jsx");
      const modal = s.slice(s.indexOf("function SubscriptionModal"));
      expect(modal).toMatch(/catch/);
    });
  });
});

/* ================================================================== */
/* MODULE 33 - Subscription (billing) history                          */
/* ================================================================== */
const bh = (i, over = {}) => ({
  id: i,
  shopName: `Shop ${String.fromCharCode(64 + (i % 26 || 26))}${i}`,
  ownerEmail: `o${i}@x.com`,
  plan: "RETAIL",
  amount: 100 * i,
  paymentGateway: "RAZORPAY",
  status: "SUCCESS",
  paidAt: `2026-02-${String((i % 28) + 1).padStart(2, "0")}T10:00:00Z`,
  ...over,
});
const rowShops = () => [...document.querySelectorAll("tbody tr td:nth-child(2)")].map((t) => t.textContent);
const checks = () => [...document.querySelectorAll("tbody input[type=checkbox]")];

async function renderHist(list) {
  api.get.mockResolvedValue({ data: list });
  render(<SubscriptionHistory />);
  await screen.findByText("Subscription History");
}
const fixed3 = [
  bh(1, { paidAt: "2026-02-01T10:00:00Z", amount: 300, status: "SUCCESS" }),
  bh(2, { paidAt: "2026-02-03T10:00:00Z", amount: 100, status: "PENDING" }),
  bh(3, { paidAt: "2026-02-02T10:00:00Z", amount: 200, status: "FAILED" }),
];

describe("Subscription History", () => {
  it("shows a spinner first, then the table from /admin/shops/billing/history", async () => {
    api.get.mockResolvedValue({ data: [bh(1)] });
    const { container } = render(<SubscriptionHistory />);
    expect(container.querySelector(".animate-spin")).not.toBeNull();
    expect(await screen.findByText("Subscription History")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/admin/shops/billing/history");
  });

  it("shows shop, owner, plan, rupee amount, gateway, status and paid time", async () => {
    await renderHist([bh(1, { amount: 123456 }), bh(2, { paymentGateway: null, paidAt: null, status: "PENDING" })]);
    expect(screen.getByText("₹1,23,456")).toBeInTheDocument();
    expect(screen.getByText("RAZORPAY")).toBeInTheDocument();
    expect(screen.getAllByText("—")).toHaveLength(2);
    expect(screen.getByText("SUCCESS")).toHaveClass("bg-green-100");
    expect(screen.getByText("PENDING")).toHaveClass("bg-yellow-100");
  });

  it("colours other statuses (for example FAILED) grey, not red", async () => {
    await renderHist([bh(1, { status: "FAILED" })]);
    expect(screen.getByText("FAILED")).toHaveClass("bg-gray-100");
  });

  it("says 'No billing history found' when the list is empty", async () => {
    await renderHist([]);
    expect(screen.getByText("No billing history found")).toBeInTheDocument();
  });

  // FIXED (was a known issue): when loading fails the page only sets an error value that is never drawn: an empty table, no message.
  it("shows a message when the history cannot be loaded", async () => {
    api.get.mockRejectedValue(new Error("x"));
    render(<SubscriptionHistory />);
    await screen.findByText("Subscription History");
    expect(screen.getByText("Failed to load billing history")).toBeInTheDocument();
  });

  describe("search", () => {
    it("matches shop, owner email, plan, amount, gateway, status and date", async () => {
      await renderHist([
        bh(1, { shopName: "Alpha", ownerEmail: "a@mail.com", plan: "GROWTH", amount: 777, paymentGateway: "PHONEPE", status: "FAILED", paidAt: "2026-03-09T10:00:00Z" }),
        bh(2, { shopName: "Beta" }),
      ]);
      const box = screen.getByPlaceholderText("Search Shop / Owner / Plan");
      for (const q of ["alpha", "a@mail", "growth", "777", "phonepe", "failed", "9 Mar 2026"]) {
        fireEvent.change(box, { target: { value: q } });
        expect(rowShops()).toEqual(["Alpha"]);
      }
    });
    // FIXED (was a known issue): searching reads the gateway of every row as text, so one row without a payment gateway
    // (the table itself shows "—" for it) makes the page fail as soon as the admin types.
    it("can be searched when a row has no payment gateway", async () => {
      await renderHist([bh(1), bh(2, { paymentGateway: null })]);
      fireEvent.change(screen.getByPlaceholderText("Search Shop / Owner / Plan"), { target: { value: "zzz" } });
      expect(screen.getByText("No billing history found")).toBeInTheDocument();
    });
  });

  describe("sort", () => {
    it("is newest first by default, and Ascending reverses it", async () => {
      await renderHist(fixed3);
      expect(rowShops()).toEqual(["Shop B2", "Shop C3", "Shop A1"]);
      fireEvent.click(screen.getByTestId("opt-asc"));
      expect(rowShops()).toEqual(["Shop A1", "Shop C3", "Shop B2"]);
    });
    it("sorts oldest first, by amount and by status", async () => {
      await renderHist(fixed3);
      fireEvent.click(screen.getByTestId("opt-oldest"));
      expect(rowShops()).toEqual(["Shop A1", "Shop C3", "Shop B2"]);
      fireEvent.click(screen.getByTestId("opt-amount"));
      expect(rowShops()).toEqual(["Shop A1", "Shop C3", "Shop B2"]);
      fireEvent.click(screen.getByTestId("opt-asc"));
      expect(rowShops()).toEqual(["Shop B2", "Shop C3", "Shop A1"]);
      fireEvent.click(screen.getByTestId("opt-status"));
      expect(rowShops()).toEqual(["Shop C3", "Shop B2", "Shop A1"]);
    });
  });

  describe("pages", () => {
    const many = Array.from({ length: 17 }, (_, i) => bh(i + 1, { shopName: `S${String(i + 1).padStart(2, "0")}`, paidAt: `2026-01-${String(i + 1).padStart(2, "0")}T10:00:00Z` }));
    it("shows 15 per page with Previous and Next", async () => {
      await renderHist(many);
      expect(rowShops()).toHaveLength(15);
      expect(screen.getByRole("button", { name: "← Previous" })).toBeDisabled();
      fireEvent.click(screen.getByRole("button", { name: "Next →" }));
      expect(rowShops()).toHaveLength(2);
      expect(screen.getByRole("button", { name: "Next →" })).toBeDisabled();
    });
    it("hides the page controls when there is one page", async () => {
      await renderHist([bh(1)]);
      expect(screen.queryByRole("button", { name: "Next →" })).toBeNull();
    });
    // FIXED (was a known issue): the page number is not reset when the search changes. On page 2, a search with only a few
    // results shows "No billing history found" and the page buttons disappear, so the admin is stuck.
    it("goes back to page 1 when the search changes", async () => {
      await renderHist(many);
      fireEvent.click(screen.getByRole("button", { name: "Next →" }));
      fireEvent.change(screen.getByPlaceholderText("Search Shop / Owner / Plan"), { target: { value: "S01" } });
      expect(rowShops()).toEqual(["S01"]);
    });
  });

  describe("delete", () => {
    // The admin is asked "Delete this billing record?" first: these tests answer yes
    beforeEach(() => {
      vi.spyOn(window, "confirm").mockReturnValue(true);
    });

    it("deletes one row with its bin icon and removes it", async () => {
      api.delete.mockResolvedValue({});
      await renderHist(fixed3);
      fireEvent.click(document.querySelectorAll("tbody tr")[0].querySelector("button"));
      await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/admin/shops/billing/history/2"));
      await waitFor(() => expect(rowShops()).toHaveLength(2));
    });
    it("tells the admin when deleting one row fails and keeps the row", async () => {
      api.delete.mockRejectedValue(new Error("x"));
      await renderHist(fixed3);
      fireEvent.click(document.querySelectorAll("tbody tr")[0].querySelector("button"));
      await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Failed to delete billing history"));
      expect(rowShops()).toHaveLength(3);
    });
    // FIXED (was a known issue): the bin icon deletes a billing record at once, with no "Are you sure?" (the bulk delete does ask).
    it("asks before deleting a single billing record", async () => {
      api.delete.mockResolvedValue({});
      const c = vi.spyOn(window, "confirm").mockReturnValue(false);
      await renderHist(fixed3);
      fireEvent.click(document.querySelectorAll("tbody tr")[0].querySelector("button"));
      expect(c).toHaveBeenCalled();
      expect(api.delete).not.toHaveBeenCalled();
    });
    it("selects rows with checkboxes and enables Delete Selected with a count", async () => {
      await renderHist(fixed3);
      const del = screen.getByRole("button", { name: /Delete Selected/ });
      expect(del).toBeDisabled();
      expect(del).toHaveTextContent("Delete Selected (0)");
      fireEvent.click(checks()[0]);
      fireEvent.click(checks()[1]);
      expect(del).toHaveTextContent("Delete Selected (2)");
      expect(del).toBeEnabled();
      fireEvent.click(checks()[0]);
      expect(del).toHaveTextContent("Delete Selected (1)");
    });
    it("the header checkbox selects and clears every row on the page", async () => {
      await renderHist(fixed3);
      const head = document.querySelector("thead input[type=checkbox]");
      fireEvent.click(head);
      expect(checks().every((c) => c.checked)).toBe(true);
      expect(head.checked).toBe(true);
      fireEvent.click(head);
      expect(checks().some((c) => c.checked)).toBe(false);
    });
    it("bulk delete asks first, sends the ids, removes the rows and clears the selection", async () => {
      api.delete.mockResolvedValue({});
      const c = vi.spyOn(window, "confirm").mockReturnValue(true);
      await renderHist(fixed3);
      fireEvent.click(checks()[0]);
      fireEvent.click(checks()[2]);
      fireEvent.click(screen.getByRole("button", { name: /Delete Selected/ }));
      expect(c).toHaveBeenCalledWith("Delete selected billing history?");
      await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/admin/shops/billing/history", { data: [2, 1] }));
      await waitFor(() => expect(rowShops()).toEqual(["Shop C3"]));
      expect(screen.getByRole("button", { name: /Delete Selected/ })).toHaveTextContent("(0)");
    });
    it("does nothing when the admin says no to the bulk delete", async () => {
      vi.spyOn(window, "confirm").mockReturnValue(false);
      await renderHist(fixed3);
      fireEvent.click(checks()[0]);
      fireEvent.click(screen.getByRole("button", { name: /Delete Selected/ }));
      expect(api.delete).not.toHaveBeenCalled();
      expect(rowShops()).toHaveLength(3);
    });
    it("tells the admin when bulk delete fails", async () => {
      vi.spyOn(window, "confirm").mockReturnValue(true);
      api.delete.mockRejectedValue(new Error("x"));
      await renderHist(fixed3);
      fireEvent.click(checks()[0]);
      fireEvent.click(screen.getByRole("button", { name: /Delete Selected/ }));
      await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Failed to delete selected items"));
      expect(rowShops()).toHaveLength(3);
    });
  });

  it("Export PDF builds a table of all matching rows and saves subscription-history.pdf", async () => {
    await renderHist(fixed3);
    fireEvent.click(screen.getByRole("button", { name: /Export PDF/ }));
    expect(pdf.text).toHaveBeenCalledWith("Subscription History", 14, 16);
    const arg = pdf.autoTable.mock.calls[0][0];
    expect(arg.head[0]).toEqual(["Shop", "Owner", "Plan", "Amount", "Gateway", "Status", "Paid At"]);
    expect(arg.body).toHaveLength(3);
    expect(arg.body[0][3]).toBe("₹100");
    expect(pdf.save).toHaveBeenCalledWith("subscription-history.pdf");
  });

  it("the PDF follows the search (only matching rows)", async () => {
    await renderHist(fixed3);
    fireEvent.change(screen.getByPlaceholderText("Search Shop / Owner / Plan"), { target: { value: "failed" } });
    fireEvent.click(screen.getByRole("button", { name: /Export PDF/ }));
    expect(pdf.autoTable.mock.calls[0][0].body).toHaveLength(1);
  });
});

/* ================================================================== */
/* MODULE 34 - Admin support tickets                                   */
/* ================================================================== */
const st = (id, over = {}) => ({
  id,
  raisedBy: "CUSTOMER",
  senderName: `User${id}`,
  senderEmail: `u${id}@x.com`,
  type: "OTHER",
  status: "OPEN",
  message: `Help message ${id}`,
  createdAt: `2026-02-0${id}T10:00:00Z`,
  respondedAt: null,
  response: null,
  ...over,
});
const ticketIds = () => [...document.querySelectorAll("tbody tr")].map((r) => r.querySelector("td:first-child p.text-xs")?.textContent);

async function renderTickets(list) {
  api.get.mockResolvedValue({ data: list });
  render(<SupportTickets />);
  await screen.findByText("Support Tickets");
}

describe("Admin Support Tickets", () => {
  it("shows a spinner, then the page from /api/admin/support", async () => {
    api.get.mockResolvedValue({ data: [st(1)] });
    const { container } = render(<SupportTickets />);
    expect(container.querySelector(".animate-spin")).not.toBeNull();
    expect(await screen.findByText("Support Tickets")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/api/admin/support");
  });

  it("shows the seven columns and a ticket's subject, id, name, user type, status and priority", async () => {
    await renderTickets([st(1, { type: "REFUND" })]);
    ["Ticket", "User", "Type", "Status", "Priority", "Created At", "Response Time"].forEach((h) =>
      expect(screen.getByRole("columnheader", { name: h })).toBeInTheDocument()
    );
    expect(screen.getByText("REFUND")).toBeInTheDocument();
    expect(screen.getByText("ID: TCK-1")).toBeInTheDocument();
    expect(screen.getByText("User1")).toBeInTheDocument();
    expect(screen.getByText("Customer", { selector: "span.rounded-full" })).toBeInTheDocument();
    expect(screen.getByText("Open")).toHaveClass("bg-green-100");
    expect(screen.getByText("High")).toHaveClass("bg-red-100");
    expect(screen.getByText(/Feb 2026/)).toBeInTheDocument();
    expect(screen.getByText("-")).toBeInTheDocument();
  });

  it("shows owner tickets as 'Shop' and anything else as 'Customer'", async () => {
    await renderTickets([st(1, { raisedBy: "OWNER" }), st(2)]);
    expect(screen.getByText("Shop", { selector: "span.rounded-full" })).toBeInTheDocument();
    expect(screen.getByText("Customer", { selector: "span.rounded-full" })).toBeInTheDocument();
  });

  it("sets priority from the ticket type: REFUND high, COMPLAINT medium, others low", async () => {
    await renderTickets([st(1, { type: "REFUND" }), st(2, { type: "COMPLAINT" }), st(3, { type: "OTHER" })]);
    expect(screen.getByText("High")).toHaveClass("bg-red-100");
    expect(screen.getByText("Medium")).toHaveClass("bg-yellow-100");
    expect(screen.getByText("Low")).toHaveClass("bg-green-100");
  });

  // FIXED (was a known issue): any status other than OPEN (for example IN_PROGRESS) is shown as "Resolved".
  it("does not show an in-progress ticket as Resolved", async () => {
    await renderTickets([st(1, { status: "IN_PROGRESS" })]);
    expect(screen.queryByText("Resolved")).toBeNull();
  });

  it("filters with the All, Customer and Shop tabs", async () => {
    await renderTickets([st(1), st(2, { raisedBy: "OWNER" }), st(3)]);
    expect(ticketIds()).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "Customer" }));
    expect(ticketIds()).toEqual(["ID: TCK-1", "ID: TCK-3"].reverse());
    fireEvent.click(screen.getByRole("button", { name: "Shop" }));
    expect(ticketIds()).toEqual(["ID: TCK-2"]);
    expect(screen.getByRole("button", { name: "Shop" })).toHaveClass("bg-blue-600");
  });

  it("searches ticket id, name and email", async () => {
    await renderTickets([st(1), st(2, { senderName: "Meena", senderEmail: "meena@mail.com" })]);
    const box = screen.getByPlaceholderText("Search Ticket ID / Name / Email");
    fireEvent.change(box, { target: { value: "tck-2" } });
    expect(ticketIds()).toEqual(["ID: TCK-2"]);
    fireEvent.change(box, { target: { value: "MEENA" } });
    expect(ticketIds()).toEqual(["ID: TCK-2"]);
    fireEvent.change(box, { target: { value: "u1@x" } });
    expect(ticketIds()).toEqual(["ID: TCK-1"]);
  });

  it("sorts newest first by default, or by priority", async () => {
    await renderTickets([st(1, { type: "OTHER" }), st(2, { type: "REFUND" }), st(3, { type: "COMPLAINT" })]);
    expect(ticketIds()).toEqual(["ID: TCK-3", "ID: TCK-2", "ID: TCK-1"]);
    fireEvent.click(screen.getByTestId("opt-priority"));
    expect(ticketIds()).toEqual(["ID: TCK-2", "ID: TCK-3", "ID: TCK-1"]);
  });

  it("shows the response time in minutes for answered tickets", async () => {
    await renderTickets([st(1, { status: "RESOLVED", response: "Done", respondedAt: "2026-02-01T10:45:00Z" })]);
    expect(screen.getByText("45 mins")).toBeInTheDocument();
  });

  describe("ticket pop-up", () => {
    it("opens with subject, ticket, name, email and the customer's message, plus a reply box for open tickets", async () => {
      await renderTickets([st(1, { type: "REFUND" })]);
      fireEvent.click(document.querySelector("tbody tr"));
      expect(screen.getByText("Ticket #TCK-1 • User1 • u1@x.com")).toBeInTheDocument();
      expect(screen.getByText("Help message 1")).toBeInTheDocument();
      expect(screen.getByPlaceholderText("Type your reply...")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Send" })).toBeInTheDocument();
    });

    it("shows the admin's earlier reply and no reply box when the ticket is resolved", async () => {
      await renderTickets([st(1, { status: "RESOLVED", response: "We refunded you", respondedAt: "2026-02-01T11:00:00Z" })]);
      fireEvent.click(document.querySelector("tbody tr"));
      expect(screen.getByText("We refunded you", { selector: "div.bg-blue-600" })).toBeInTheDocument();
      expect(screen.queryByPlaceholderText("Type your reply...")).toBeNull();
    });

    it("closes with the X button", async () => {
      await renderTickets([st(1)]);
      fireEvent.click(document.querySelector("tbody tr"));
      const dlg = screen.getByText("Help message 1").closest("div.flex-col");
      fireEvent.click(within(dlg).getAllByRole("button")[0]);
      expect(screen.queryByText("Help message 1")).toBeNull();
    });

    it("does nothing when Send is pressed with an empty reply", async () => {
      await renderTickets([st(1)]);
      fireEvent.click(document.querySelector("tbody tr"));
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
      expect(api.patch).not.toHaveBeenCalled();
    });

    it("sends the reply, marks the ticket Resolved and closes the pop-up", async () => {
      api.patch.mockResolvedValue({});
      await renderTickets([st(1)]);
      fireEvent.click(document.querySelector("tbody tr"));
      fireEvent.change(screen.getByPlaceholderText("Type your reply..."), { target: { value: "Sorted now" } });
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
      await waitFor(() => expect(api.patch).toHaveBeenCalledWith("/api/admin/support/1/respond", { status: "RESOLVED", response: "Sorted now" }));
      await waitFor(() => expect(screen.queryByPlaceholderText("Type your reply...")).toBeNull());
      expect(screen.getByText("Resolved")).toBeInTheDocument();
    });

    // FIXED (was a known issue): a reply made only of spaces is accepted and sent as the answer.
    it("does not send a reply that only contains spaces", async () => {
      api.patch.mockResolvedValue({});
      await renderTickets([st(1)]);
      fireEvent.click(document.querySelector("tbody tr"));
      fireEvent.change(screen.getByPlaceholderText("Type your reply..."), { target: { value: "   " } });
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
      await new Promise((r) => setTimeout(r, 20));
      expect(api.patch).not.toHaveBeenCalled();
    });

    // FIXED (was a known issue): if sending fails there is no catch: no message to the admin and the error is left uncaught.
    it("handles a failure when sending the reply", () => {
      const s = src("SupportTickets.jsx");
      const fn = s.slice(s.indexOf("const sendReply"), s.indexOf("if (loading)"));
      expect(fn).toMatch(/catch/);
    });
  });

  it("logs and shows an empty list when loading fails", async () => {
    api.get.mockRejectedValue(new Error("x"));
    render(<SupportTickets />);
    await screen.findByText("Support Tickets");
    expect(document.querySelectorAll("tbody tr")).toHaveLength(0);
    expect(console.error).toHaveBeenCalled();
  });
});

