import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, within, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@/i18n";
import api from "@/lib/axios";
import OwnerEarningsPage from "@/pages/dashboard/OwnerEarningsPage";
import OrdersTable from "@/components/ownerOrder/OrdersTable";
import { exportOrdersPDF } from "@/components/ownerOrder/exportOrdersPDF";

vi.mock("@/lib/axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    defaults: { withCredentials: true },
    interceptors: { request: { handlers: [] }, response: { handlers: [] } },
  },
}));

vi.mock("recharts", () => {
  const Box = (testid) => ({ data, children }) => (
    <div data-testid={testid} data-points={JSON.stringify(data ?? null)}>{children}</div>
  );
  const Nothing = () => null;
  return {
    ResponsiveContainer: ({ children }) => <div>{children}</div>,
    LineChart: Box("line-chart"),
    BarChart: Box("bar-chart"),
    PieChart: ({ children }) => <div data-testid="pie-chart">{children}</div>,
    Pie: Box("pie"),
    Cell: () => null,
    Legend: Nothing,
    Line: Nothing,
    Bar: Nothing,
    XAxis: Nothing,
    YAxis: Nothing,
    Tooltip: Nothing,
    CartesianGrid: Nothing,
  };
});

vi.mock("@/pages/ai/HelpAssistant", () => ({ default: () => <div data-testid="help-assistant" /> }));

const pdf = {
  setFillColor: vi.fn(),
  rect: vi.fn(),
  roundedRect: vi.fn(),
  setFont: vi.fn(),
  setFontSize: vi.fn(),
  setTextColor: vi.fn(),
  text: vi.fn(),
  getTextWidth: vi.fn(() => 40),
  addPage: vi.fn(),
  save: vi.fn(),
  internal: { pageSize: { getWidth: () => 595, getHeight: () => 842 } },
};
vi.mock("jspdf", () => ({ jsPDF: vi.fn(function () { return pdf; }) }));

const ALL = [
  "REVENUE_GRAPH_WEEK", "REVENUE_GRAPH_MONTH", "REVENUE_GRAPH_YEAR",
  "MONTHLY_EARNINGS", "AVG_ORDER_VALUE", "LIVE_ORDER_TRACKING_BASIC", "LIVE_ORDER_TRACKING_ADVANCED",
  "PAYMENT_PIE_BASIC", "PAYMENT_PIE_FULL", "TOP_SELLING_3", "TOP_SELLING_5",
  "EXPORT_EXCEL", "EXPORT_PDF", "ORDER_FILTERS",
];

const newClient = () => new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });

/* a date string the way OrdersTable expects it: D/M/YYYY */
const dmy = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - offsetDays);
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  global.URL.createObjectURL = vi.fn(() => "blob:csv");
  global.URL.revokeObjectURL = vi.fn();
});

/* ================================================================== */
describe("OwnerEarningsPage", () => {
  let d;
  function setupApi(over = {}) {
    d = {
      kpis: { totalEarnings: 5000, lastTotalEarnings: 4000, monthlyEarnings: 1200, avgOrderValue: 250, pendingPayments: 300, totalOrders: 20 },
      trend: [{ date: "2025-03-03", revenue: 90 }],
      status: [{ name: "COMPLETED", value: 6 }, { name: "NEW", value: 4 }],
      methods: [{ name: "UPI", value: 5 }, { name: "COD", value: 4 }, { name: "CARD", value: 1 }],
      top: [{ name: "Rice", revenue: 900 }],
      subscription: { currentPlan: "GROWTH" },
      orders: [],
      features: ALL,
      ...over,
    };
    api.get.mockImplementation((url) => {
      const ok = (data) => Promise.resolve({ data });
      if (url === "/api/owner/earnings/kpis") return d.kpis instanceof Error ? Promise.reject(d.kpis) : ok(d.kpis);
      if (url.startsWith("/api/owner/earnings/revenue-trend")) return ok(d.trend);
      if (url === "/api/owner/orders/status-summary") return ok(d.status);
      if (url === "/api/owner/payments/method-breakdown") return ok(d.methods);
      if (url === "/api/owner/top-products") return ok(d.top);
      if (url === "/api/owner/owner/dashboard/subscription") return ok(d.subscription);
      if (url === "/owner/orders") return ok(d.orders);
      if (url === "/api/subscription/features") return ok({ features: d.features });
      return Promise.reject(new Error(`unmocked ${url}`));
    });
  }
  const renderPage = () =>
    render(
      <QueryClientProvider client={newClient()}>
        <MemoryRouter>
          <OwnerEarningsPage />
        </MemoryRouter>
      </QueryClientProvider>
    );
  const loaded = () => screen.findByText("Total Earnings");
  const kpi = (title) => screen.getByText(title, { selector: "p.text-xs" }).closest("div.rounded-3xl");

  it("shows a loader until the figures and plan arrive", async () => {
    api.get.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("shows the five KPI cards for a full plan", async () => {
    setupApi();
    renderPage();
    await loaded();
    expect(kpi("Total Earnings")).toHaveTextContent("₹5000");
    expect(kpi("Monthly Earnings")).toHaveTextContent("₹1200");
    expect(kpi("Pending Payments")).toHaveTextContent("₹300");
    expect(kpi("Total Orders")).toHaveTextContent("20");
    expect(kpi("Avg Order Value")).toHaveTextContent("₹250");
  });

  it("shows zeros when a figure is missing", async () => {
    setupApi({ kpis: {} });
    renderPage();
    await loaded();
    expect(kpi("Total Earnings")).toHaveTextContent("₹0");
    expect(kpi("Total Orders")).toHaveTextContent("0");
  });

  it("locks Monthly Earnings and Avg Order Value without their features", async () => {
    setupApi({ features: ["REVENUE_GRAPH_WEEK"] });
    renderPage();
    await loaded();
    expect(screen.getByText("Upgrade your plan to view monthly earnings")).toBeInTheDocument();
    expect(screen.getByText("Upgrade your plan to view average order value")).toBeInTheDocument();
  });

  // FIXED (was a known issue): each KPI card computes a "change since last period" but never shows it.
  it("shows how much total earnings changed since last period", async () => {
    setupApi();
    renderPage();
    await loaded();
    expect(kpi("Total Earnings")).toHaveTextContent("25%");
  });

  it("still shows the page when the KPI request fails", async () => {
    setupApi({ kpis: new Error("500") });
    renderPage();
    await loaded();
    expect(kpi("Total Earnings")).toHaveTextContent("₹0");
  });

  describe("revenue trend", () => {
    it("asks for the weekly trend first and shows Mon to Sun", async () => {
      setupApi();
      renderPage();
      await loaded();
      await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/owner/earnings/revenue-trend?range=week"));
      await waitFor(() => {
        const pts = JSON.parse(screen.getByTestId("line-chart").dataset.points);
        expect(pts.map((p) => p.label)).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
        expect(pts[0].value).toBe(90);
      });
    });

    it("switching to Month fetches the monthly trend", async () => {
      setupApi();
      renderPage();
      await loaded();
      await screen.findByTestId("line-chart");
      fireEvent.click(screen.getByRole("button", { name: /Month/ }));
      await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/owner/earnings/revenue-trend?range=month"));
    });

    it("locks the revenue trend when the range's feature is missing", async () => {
      setupApi({ features: [] });
      renderPage();
      await loaded();
      expect(screen.queryByTestId("line-chart")).toBeNull();
      expect(screen.getAllByText("Upgrade your plan to view revenue trends").length).toBeGreaterThan(0);
    });

    it("does not ask for the trend without the feature", async () => {
      setupApi({ features: [] });
      renderPage();
      await loaded();
      expect(api.get).not.toHaveBeenCalledWith(expect.stringContaining("revenue-trend"));
    });
  });

  describe("live order status", () => {
    it("locks the card without either tracking feature", async () => {
      setupApi({ features: ["REVENUE_GRAPH_WEEK"] });
      renderPage();
      await loaded();
      expect(screen.getByText("Upgrade your plan to view order status insights")).toBeInTheDocument();
    });

    it("shows the pie and legend percentages on the advanced plan", async () => {
      setupApi({ orders: Array.from({ length: 10 }, (_, i) => ({ orderId: i, customerName: "A", customerPhone: "1", paymentMode: "COD", totalAmount: 1, status: "NEW", createdAt: new Date().toISOString() })) });
      renderPage();
      await loaded();
      await waitFor(() => expect(screen.getByTestId("pie-chart")).toBeInTheDocument());
      expect(JSON.parse(screen.getByTestId("pie").dataset.points)).toEqual(d.status);
      await waitFor(() => expect(screen.getByText("COMPLETED (60%)")).toBeInTheDocument());
      expect(screen.getByText("NEW (40%)")).toBeInTheDocument();
    });

    it("on the basic plan shows an upgrade hint and the legend but no pie", async () => {
      setupApi({ features: ["REVENUE_GRAPH_WEEK", "LIVE_ORDER_TRACKING_BASIC"] });
      renderPage();
      await loaded();
      expect(screen.queryByTestId("pie-chart")).toBeNull();
      expect(screen.getAllByText(/Upgrade to Growth to unlock full payment analytics/).length).toBeGreaterThan(0);
    });

    // FIXED (was a known issue): the legend divides by the order count, so it shows Infinity% (or NaN%) until the orders have loaded or when there are none.
    it("never shows Infinity or NaN in the legend", async () => {
      setupApi({ orders: [] });
      renderPage();
      await loaded();
      await screen.findByText(/COMPLETED/);
      expect(screen.queryByText(/NaN|Infinity/)).toBeNull();
    });
  });

  describe("payment methods", () => {
    it("is locked without the basic feature", async () => {
      setupApi({ features: ["REVENUE_GRAPH_WEEK"] });
      renderPage();
      await loaded();
      expect(screen.getByText("Upgrade your plan to view payment method breakdown")).toBeInTheDocument();
    });

    it("shows only UPI and COD on the basic plan, with an upgrade hint", async () => {
      setupApi({ features: ["PAYMENT_PIE_BASIC", "REVENUE_GRAPH_WEEK"] });
      renderPage();
      await loaded();
      await waitFor(() => {
        const bars = screen.getAllByTestId("bar-chart").map((b) => JSON.parse(b.dataset.points));
        expect(bars.some((pts) => pts.length === 2 && pts.map((p) => p.name).join() === "UPI,COD")).toBe(true);
      });
      expect(screen.getByText(/Upgrade to Growth to unlock full payment analytics/)).toBeInTheDocument();
    });

    it("shows every method on the full plan", async () => {
      setupApi();
      renderPage();
      await loaded();
      await waitFor(() => {
        const bars = screen.getAllByTestId("bar-chart").map((b) => JSON.parse(b.dataset.points));
        expect(bars.some((pts) => pts.map((p) => p.name).join() === "UPI,COD,CARD")).toBe(true);
      });
    });
  });

  describe("top products", () => {
    it("is locked without TOP_SELLING_3 or TOP_SELLING_5", async () => {
      setupApi({ features: ["REVENUE_GRAPH_WEEK"] });
      renderPage();
      await loaded();
      expect(screen.getByText("Upgrade to Growth or Business plan")).toBeInTheDocument();
    });

    it("shows an empty message when there are no products", async () => {
      setupApi({ top: [] });
      renderPage();
      await loaded();
      expect(await screen.findByText("No product data available")).toBeInTheDocument();
    });

    it("draws the products' revenue bars", async () => {
      setupApi();
      renderPage();
      await loaded();
      await waitFor(() => {
        const bars = screen.getAllByTestId("bar-chart").map((b) => JSON.parse(b.dataset.points));
        expect(bars.some((pts) => pts[0] && pts[0].name === "Rice" && pts[0].revenue === 900)).toBe(true);
      });
    });
  });

  it("shows the orders table, the help assistant and the footer", async () => {
    setupApi();
    renderPage();
    await loaded();
    expect(screen.getByRole("heading", { name: "Orders" })).toBeInTheDocument();
    expect(screen.getByTestId("help-assistant")).toBeInTheDocument();
    expect(screen.getByText(/All Rights Reserved by/)).toBeInTheDocument();
  });

  it("turns orders from the server into table rows", async () => {
    const original = Date.prototype.toLocaleDateString;
    vi.spyOn(Date.prototype, "toLocaleDateString").mockImplementation(function (loc, opts) {
      return opts ? original.call(this, loc, opts) : `${this.getDate()}/${this.getMonth() + 1}/${this.getFullYear()}`;
    });
    setupApi({
      orders: [{ orderId: 55, customerName: "Asha", customerPhone: "9876543210", paymentMode: "UPI", totalAmount: 420, status: "PAID", createdAt: new Date().toISOString() }],
    });
    renderPage();
    await loaded();
    expect(await screen.findByText("#55")).toBeInTheDocument();
    expect(screen.getByText("Asha")).toBeInTheDocument();
    expect(screen.getByText("₹420")).toBeInTheDocument();
    vi.restoreAllMocks();
  });
});

/* ================================================================== */
describe("OrdersTable", () => {
  const order = (id, over = {}) => ({
    id,
    date: dmy(0),
    time: "10:20 am",
    customer: `Customer${id}`,
    waNumber: "9876543210",
    payment: "COD",
    amount: id * 10,
    status: "NEW",
    ...over,
  });

  function renderTable(rows, features = ALL) {
    api.get.mockImplementation((url) =>
      url === "/api/subscription/features" ? Promise.resolve({ data: { features } }) : Promise.reject(new Error(url))
    );
    return render(
      <QueryClientProvider client={newClient()}>
        <OrdersTable ordersTable={rows} />
      </QueryClientProvider>
    );
  }
  const body = () => within(document.querySelector("tbody"));
  const ids = () => Array.from(document.querySelectorAll("tbody tr td:first-child")).map((td) => td.textContent);
  const ready = () => screen.findByPlaceholderText("Search orders...");

  it("shows an empty message when there are no orders", async () => {
    renderTable([]);
    expect(await screen.findByText("No orders found")).toBeInTheDocument();
  });

  it("shows each order's id, date, time, customer, payment, amount and status", async () => {
    renderTable([order(1, { status: "PAID", payment: "UPI" })]);
    await ready();
    const row = body().getByText("#1").closest("tr");
    const t = new Date();
    expect(row).toHaveTextContent(`${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`);
    expect(row).toHaveTextContent("10:20");
    expect(row).toHaveTextContent("Customer1");
    expect(row).toHaveTextContent("UPI");
    expect(row).toHaveTextContent("₹10");
    expect(row).toHaveTextContent("PAID");
  });

  it("masks the phone number except the last four digits", async () => {
    renderTable([order(1)]);
    await ready();
    expect(screen.getByText("••••••3210")).toBeInTheDocument();
  });

  it("copies the number when it is clicked and shows a tick", async () => {
    const writeText = vi.fn();
    Object.assign(navigator, { clipboard: { writeText } });
    renderTable([order(1)]);
    await ready();
    fireEvent.click(screen.getByText("••••••3210"));
    expect(writeText).toHaveBeenCalledWith("9876543210");
    expect(document.querySelector("svg.lucide-check")).not.toBeNull();
  });

  it("opens a WhatsApp chat with the order status message", async () => {
    renderTable([order(1, { waNumber: "+919876543210" })]);
    await ready();
    const link = document.querySelector('a[href^="https://wa.me/"]');
    expect(link.getAttribute("href")).toContain("9876543210");
    expect(decodeURIComponent(link.getAttribute("href"))).toContain("Hello Customer1,\nYour order #1 is currently NEW.");
    expect(link).toHaveAttribute("target", "_blank");
  });

  // FIXED (was a known issue): the +91 prefix is removed and not added back, so the WhatsApp link has no country code.
  it("keeps the country code in the WhatsApp link", async () => {
    renderTable([order(1, { waNumber: "+919876543210" })]);
    await ready();
    expect(document.querySelector('a[href^="https://wa.me/"]').getAttribute("href")).toContain("wa.me/919876543210");
  });

  it("shows nothing in the WhatsApp column when there is no number", async () => {
    renderTable([order(1, { waNumber: "" })]);
    await ready();
    expect(document.querySelector('a[href^="https://wa.me/"]')).toBeNull();
  });

  it("only shows the last 7 days at first, and shows older orders after widening the dates", async () => {
    renderTable([order(1), order(2, { date: dmy(30) })]);
    await ready();
    expect(ids()).toEqual(["#1"]);
    const from = document.querySelectorAll('input[type="date"]')[0];
    const old = new Date();
    old.setDate(old.getDate() - 40);
    fireEvent.change(from, { target: { value: `${old.getFullYear()}-${String(old.getMonth() + 1).padStart(2, "0")}-${String(old.getDate()).padStart(2, "0")}` } });
    await waitFor(() => expect(ids()).toHaveLength(2));
  });

  it("searches across id, customer, status, payment and phone", async () => {
    renderTable([order(1, { customer: "Asha" }), order(2, { customer: "Ravi", status: "PAID", payment: "UPI", waNumber: "9000000001" })]);
    await ready();
    const box = screen.getByPlaceholderText("Search orders...");
    fireEvent.change(box, { target: { value: "ravi" } });
    expect(ids()).toEqual(["#2"]);
    fireEvent.change(box, { target: { value: "upi" } });
    expect(ids()).toEqual(["#2"]);
    fireEvent.change(box, { target: { value: "9000000001" } });
    expect(ids()).toEqual(["#2"]);
    fireEvent.change(box, { target: { value: "zzz" } });
    expect(screen.getByText("No orders found")).toBeInTheDocument();
  });

  it("sorts newest first by default and toggles with the column headers", async () => {
    renderTable([order(1, { time: "09:00 am" }), order(2, { time: "11:00 am" })]);
    await ready();
    const header = (name) => screen.getAllByRole("columnheader").find((h) => h.textContent.startsWith(name));
    expect(header("Date").textContent).toContain("▼");
    fireEvent.click(header("Amount"));
    expect(ids()).toEqual(["#2", "#1"]);
    expect(header("Amount").textContent).toContain("▼");
    fireEvent.click(header("Amount"));
    expect(ids()).toEqual(["#1", "#2"]);
    expect(header("Amount").textContent).toContain("▲");
  });

  it("sorts text columns alphabetically", async () => {
    renderTable([order(1, { customer: "Bala" }), order(2, { customer: "Asha" })]);
    await ready();
    fireEvent.click(screen.getAllByRole("columnheader").find((h) => h.textContent.startsWith("Customer")));
    expect(Array.from(document.querySelectorAll("tbody tr td:nth-child(4)")).map((t) => t.textContent)).toEqual(["Bala", "Asha"]);
  });

  it("does not sort by the WhatsApp column", async () => {
    renderTable([order(1)]);
    await ready();
    const wa = screen.getAllByRole("columnheader").find((h) => h.textContent === "WhatsApp");
    expect(wa.className).not.toContain("cursor-pointer");
  });

  it("shows 10 orders per page with numbered pages and Prev / Next", async () => {
    renderTable(Array.from({ length: 12 }, (_, i) => order(i + 1)));
    await ready();
    expect(ids()).toHaveLength(10);
    expect(screen.getByRole("button", { name: "Prev" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(ids()).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "1" }));
    expect(ids()).toHaveLength(10);
  });

  it("goes back to page 1 when the search changes", async () => {
    renderTable(Array.from({ length: 12 }, (_, i) => order(i + 1)));
    await ready();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.change(screen.getByPlaceholderText("Search orders..."), { target: { value: "Customer1" } });
    await waitFor(() => expect(ids().length).toBeGreaterThan(0));
    expect(screen.queryByRole("button", { name: "Prev" })?.disabled ?? true).toBe(true);
  });

  it("hides the pager for ten orders or fewer", async () => {
    renderTable([order(1), order(2)]);
    await ready();
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
  });

  it("drops orders that have no date or time", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    renderTable([order(1), { ...order(2), time: "" }]);
    await ready();
    expect(ids()).toEqual(["#1"]);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  describe("by plan", () => {
    it("locks the search and date filters without ORDER_FILTERS", async () => {
      renderTable([order(1)], []);
      expect(await screen.findByText(/Upgrade to unlock advanced filters/)).toBeInTheDocument();
      expect(screen.queryByPlaceholderText("Search orders...")).toBeNull();
    });

    // FIXED (was a known issue): without the filters feature the table still hides anything older than 7 days and offers no way to see it.
    it("lets a plan without filters still see older orders", async () => {
      renderTable([order(1), order(2, { date: dmy(30) })], []);
      await screen.findByText(/Upgrade to unlock advanced filters/);
      expect(ids()).toHaveLength(2);
    });

    it("shows export buttons only for the features the plan has", async () => {
      const { unmount } = renderTable([order(1)], ["ORDER_FILTERS"]);
      await ready();
      expect(screen.queryByRole("button", { name: "Export CSV" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Export PDF" })).toBeNull();
      unmount();
      renderTable([order(1)], ["EXPORT_EXCEL", "ORDER_FILTERS"]);
      await ready();
      expect(screen.getByRole("button", { name: "Export CSV" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Export PDF" })).toBeNull();
    });
  });

  describe("exports", () => {
    it("Export CSV downloads orders.csv with quoted values", async () => {
      let blob;
      global.URL.createObjectURL = vi.fn((b) => ((blob = b), "blob:csv"));
      renderTable([order(1, { customer: "Asha, K" })]);
      await ready();
      const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
      fireEvent.click(screen.getByRole("button", { name: "Export CSV" }));
      expect(click).toHaveBeenCalled();
      const text = await blob.text();
      const [head, line] = text.split("\n");
      expect(head).toBe("id,customer,waNumber,payment,amount,status,date,time");
      expect(line).toContain('"Asha, K"');
      click.mockRestore();
    });

    it("Export PDF builds a report for the filtered orders", async () => {
      localStorage.setItem("fullName", "Asha");
      localStorage.setItem("shopCode", "ABC123");
      renderTable([order(1), order(2)]);
      await ready();
      fireEvent.click(screen.getByRole("button", { name: "Export PDF" }));
      expect(pdf.save).toHaveBeenCalledWith("orders-report.pdf");
    });
  });
});

/* ================================================================== */
describe("exportOrdersPDF", () => {
  const rows = (n, over = {}) =>
    Array.from({ length: n }, (_, i) => ({
      id: i + 1, date: "2025-03-10", time: "10:20", customer: "asha kumar", waNumber: "+919876543210",
      payment: "COD", amount: 100, status: "NEW", ...over,
    }));
  const run = (orders) =>
    exportOrdersPDF({ orders, fromDate: "2025-03-01", toDate: "2025-03-10", stripCountryCode: (p) => p.replace(/^\+91/, "") });
  const texts = () => pdf.text.mock.calls.map((c) => c[0]);

  it("does nothing when there are no orders", () => {
    run([]);
    expect(pdf.save).not.toHaveBeenCalled();
  });

  it("saves orders-report.pdf with a title and the date range", () => {
    run(rows(2));
    expect(pdf.save).toHaveBeenCalledWith("orders-report.pdf");
    expect(texts()).toContain("Orders Report");
    expect(texts()).toContain("Date Range: 2025-03-01 – 2025-03-10");
  });

  it("shows the owner's name and shop code, with fallbacks", () => {
    run(rows(1));
    expect(texts()).toContain("Owner | SHOP");
    pdf.text.mockClear();
    localStorage.setItem("fullName", "Asha");
    localStorage.setItem("shopCode", "ABC123");
    run(rows(1));
    expect(texts()).toContain("Asha | ABC123");
  });

  it("summarises total orders, total revenue and status counts", () => {
    run([...rows(2), ...rows(1, { status: "PAID", amount: 50 })]);
    expect(texts()).toContain("3");
    expect(texts()).toContain("INR 250");
    expect(texts()).toContain("NEW: 2");
    expect(texts()).toContain("PAID: 1");
  });

  it("writes each order with a capitalised name, phone without country code and a status code", () => {
    run(rows(1));
    expect(texts()).toEqual(expect.arrayContaining(["#1", "2025-03-10", "10:20", "Asha Kumar", "9876543210", "COD", "INR 100", "NE"]));
  });

  it("uses a short code for statuses it does not know", () => {
    run(rows(1, { status: "WEIRD" }));
    expect(texts()).toContain("WE");
  });

  it("starts a new page for long lists", () => {
    run(rows(40));
    expect(pdf.addPage).toHaveBeenCalled();
  });

  it("adds a footer with the page number", () => {
    run(rows(1));
    expect(texts().some((t) => /^Page 1 of \d+$/.test(t))).toBe(true);
    expect(texts().some((t) => t.startsWith("Powered by Qshopn"))).toBe(true);
  });
});

