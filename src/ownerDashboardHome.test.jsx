import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@/i18n";
import api from "@/lib/axios";
import OwnerDashboard from "@/pages/dashboard/OwnerDashboard";

vi.mock("@/lib/axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    defaults: { withCredentials: true },
    interceptors: { request: { handlers: [] }, response: { handlers: [] } },
  },
}));

// Charts are drawn with SVG sizes the test browser does not have, so expose their data instead.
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
    Cell: ({ fill }) => <i data-fill={fill} />,
    Line: Nothing,
    Bar: Nothing,
    XAxis: Nothing,
    YAxis: Nothing,
    Tooltip: Nothing,
    CartesianGrid: Nothing,
  };
});

// Other modules have their own tests; stand-ins keep this one about the dashboard page.
vi.mock("@/components/ownerdashboard/QrCard", () => ({ default: () => <div data-testid="qr-card">QR CARD</div> }));
vi.mock("@/pages/ai/HelpAssistant", () => ({ default: () => <div data-testid="help-assistant" /> }));
vi.mock("@/pages/dashboard/OnboardingModal", () => ({
  default: ({ onFinish }) => (
    <div data-testid="tour">
      <button onClick={onFinish}>finish-tour</button>
    </div>
  ),
}));

const ALL_FEATURES = [
  "REVENUE_GRAPH_WEEK", "REVENUE_GRAPH_MONTH", "REVENUE_GRAPH_YEAR",
  "ORDER_GRAPH_WEEK", "ORDER_GRAPH_MONTH", "ORDER_GRAPH_YEAR",
];

const defaults = () => ({
  sales: { today: 200, yesterday: 100, dayBeforeYesterday: 50, thisMonth: 3000, lastMonth: 2000, monthBeforeLast: 1000, totalSales: 5000 },
  orders: { today: 10, yesterday: 20, dayBeforeYesterday: 5, thisMonth: 300, lastMonth: 200, monthBeforeLast: 100, totalOrders: 500 },
  subscription: {
    currentPlan: "GROWTH",
    orders: { used: 40, limit: 100 },
    products: { used: 60, limit: -1 },
    categories: { used: 9, limit: 10 },
  },
  payments: [{ name: "COD", value: 6 }, { name: "UPI", value: 4 }],
  top: [{ name: "Rice", quantitySold: 3, productPrice: 100, revenue: 300 }],
  stock: {
    lowStockCount: 1,
    outOfStockCount: 1,
    lowStockProducts: [{ productName: "Dal", sellingPrice: 60, stock: 2 }],
    outOfStockProducts: [{ productName: "Salt", sellingPrice: 10, stock: 0 }],
  },
  recent: [{ orderId: 11, customerName: "Asha", totalAmount: 1500, status: "COMPLETED" }],
  revenueTrend: [{ date: "2025-03-03", revenue: 100 }],
  ordersChart: [{ date: "2025-03-03", count: 4 }],
  features: ALL_FEATURES,
  onboardingCompleted: true,
});

let d;
function setupApi(over = {}) {
  d = { ...defaults(), ...over };
  api.get.mockImplementation((url) => {
    const ok = (data) => Promise.resolve({ data });
    if (url === "/api/owner/dashboard/sales-stats") return ok(d.sales);
    if (url === "/api/owner/order-stats") return ok(d.orders);
    if (url === "/api/owner/owner/dashboard/subscription") return ok(d.subscription);
    if (url === "/api/owner/payments/method-breakdown") return ok(d.payments);
    if (url === "/api/owner/top-products") return ok(d.top);
    if (url === "/api/owner/stock-report") return ok(d.stock);
    if (url === "/owner/orders") return ok(d.recent);
    if (url.startsWith("/api/owner/earnings/revenue-trend")) return ok(d.revenueTrend);
    if (url.startsWith("/api/owner/owner/dashboard/orders-chart")) return ok(d.ordersChart);
    if (url === "/shop/onboarding/status") return ok({ onboardingCompleted: d.onboardingCompleted });
    if (url === "/api/subscription/features") return ok({ features: d.features });
    return Promise.reject(new Error(`unmocked ${url}`));
  });
}

function renderDashboard() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <MemoryRouter>
        <OwnerDashboard />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const loaded = () => screen.findByText("Performance Overview");
const card = (heading) => screen.getByRole("heading", { name: heading, level: 4 }).closest("div.rounded-3xl");
const rowOf = (c, label) => within(c).getByText(label).parentElement;

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  setupApi();
});

/* ------------------------------------------------------------------ */
describe("OwnerDashboard - loading", () => {
  it("shows the loader until the summary arrives", async () => {
    api.get.mockImplementation(() => new Promise(() => {}));
    renderDashboard();
    expect(screen.getByText("Loading Dashboard...")).toBeInTheDocument();
    expect(screen.queryByText("Performance Overview")).toBeNull();
  });

  it("asks for every summary in one go", async () => {
    renderDashboard();
    await loaded();
    [
      "/api/owner/dashboard/sales-stats",
      "/api/owner/order-stats",
      "/api/owner/owner/dashboard/subscription",
      "/api/owner/payments/method-breakdown",
      "/api/owner/top-products",
      "/api/owner/stock-report",
      "/owner/orders",
    ].forEach((u) => expect(api.get).toHaveBeenCalledWith(u));
  });

  it("shows zeros and a plan notice when the summary cannot be loaded", async () => {
    const original = api.get.getMockImplementation();
    api.get.mockImplementation((url) => (url === "/api/owner/order-stats" ? Promise.reject(new Error("500")) : original(url)));
    renderDashboard();
    await loaded();
    expect(within(card("Sales")).getAllByText("₹0").length).toBeGreaterThan(0);
    expect(screen.getByText(/Subscription details are not available/)).toBeInTheDocument();
  });

  it("shows the copyright footer and the Sales Summary note", async () => {
    renderDashboard();
    await loaded();
    expect(screen.getByText(/All Rights Reserved by/)).toBeInTheDocument();
    expect(screen.getByText("Sales Summary")).toBeInTheDocument();
    expect(screen.getByText("Weekly & Monthly performance overview")).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("OwnerDashboard - sales card", () => {
  it("shows total sales and the comparison note", async () => {
    renderDashboard();
    await loaded();
    const c = card("Sales");
    expect(within(c).getByText("₹5000")).toBeInTheDocument();
    expect(within(c).getByText("Compared to last period")).toBeInTheDocument();
  });

  it("shows growth against yesterday in the badge", async () => {
    renderDashboard();
    await loaded();
    expect(within(card("Sales")).getByText("+100% Growth")).toBeInTheDocument();
  });

  it("shows +0% when yesterday had no sales", async () => {
    setupApi({ sales: { ...defaults().sales, today: 50, yesterday: 0 } });
    renderDashboard();
    await loaded();
    expect(within(card("Sales")).getByText("+0% Growth")).toBeInTheDocument();
  });

  it("shows a decline badge in red", async () => {
    setupApi({ sales: { ...defaults().sales, today: 50, yesterday: 100 } });
    renderDashboard();
    await loaded();
    const badge = within(card("Sales")).getByText(/Decline/);
    expect(badge.className).toContain("bg-red-100");
  });

  // FIXED (was a known issue): the decline badge reads "-50% Decline" (a minus sign and the word Decline together).
  it("words a decline without a double negative", async () => {
    setupApi({ sales: { ...defaults().sales, today: 50, yesterday: 100 } });
    renderDashboard();
    await loaded();
    expect(within(card("Sales")).getByText("50% Decline")).toBeInTheDocument();
  });

  it("lists today, yesterday, this month and last month with change arrows", async () => {
    renderDashboard();
    await loaded();
    const c = card("Sales");
    expect(rowOf(c, "Today")).toHaveTextContent("₹200▲100%");
    expect(rowOf(c, "Yesterday")).toHaveTextContent("₹100▲100%");
    expect(rowOf(c, "This Month")).toHaveTextContent("₹3000▲50%");
    expect(rowOf(c, "Last Month")).toHaveTextContent("₹2000▲100%");
  });

  it("shows a red down arrow when a period fell", async () => {
    setupApi({ sales: { ...defaults().sales, thisMonth: 1000, lastMonth: 2000 } });
    renderDashboard();
    await loaded();
    expect(rowOf(card("Sales"), "This Month")).toHaveTextContent("▼50%");
  });

  it("shows 0% when the previous period was zero", async () => {
    setupApi({ sales: { ...defaults().sales, dayBeforeYesterday: 0 } });
    renderDashboard();
    await loaded();
    expect(rowOf(card("Sales"), "Yesterday")).toHaveTextContent("▲0%");
  });

  it("treats missing values as 0", async () => {
    setupApi({ sales: {} });
    renderDashboard();
    await loaded();
    expect(rowOf(card("Sales"), "Today")).toHaveTextContent("₹0▲0%");
  });
});

/* ------------------------------------------------------------------ */
describe("OwnerDashboard - orders card", () => {
  it("shows total orders and a decline badge for fewer orders today", async () => {
    renderDashboard();
    await loaded();
    const c = card("Orders");
    expect(within(c).getByText("500")).toBeInTheDocument();
    expect(within(c).getByText(/Decline/).className).toContain("bg-red-100");
  });

  it("lists the four periods with their counts", async () => {
    renderDashboard();
    await loaded();
    const c = card("Orders");
    expect(rowOf(c, "Today")).toHaveTextContent("10▼50%");
    expect(rowOf(c, "Yesterday")).toHaveTextContent("20▲300%");
    expect(rowOf(c, "This Month")).toHaveTextContent("300▲50%");
    expect(rowOf(c, "Last Month")).toHaveTextContent("200▲100%");
  });
});

/* ------------------------------------------------------------------ */
describe("OwnerDashboard - plan limits on the stat rows", () => {
  it.each([
    ["FREE", ["Today"], ["Yesterday", "This Month", "Last Month"]],
    ["RETAIL", ["Today", "This Month"], ["Yesterday", "Last Month"]],
    ["GROWTH", ["Today", "Yesterday", "This Month", "Last Month"], []],
    ["BUSINESS", ["Today", "Yesterday", "This Month", "Last Month"], []],
  ])("%s plan shows %j and locks %j", async (plan, shown, locked) => {
    setupApi({ subscription: { ...defaults().subscription, currentPlan: plan } });
    renderDashboard();
    await loaded();
    const c = card("Sales");
    shown.forEach((l) => expect(rowOf(c, l)).not.toHaveTextContent("Locked"));
    locked.forEach((l) => expect(rowOf(c, l)).toHaveTextContent("Locked"));
  });

  it("treats a missing subscription as the FREE plan", async () => {
    setupApi({ subscription: null });
    renderDashboard();
    await loaded();
    expect(rowOf(card("Sales"), "Yesterday")).toHaveTextContent("Locked");
  });
});

/* ------------------------------------------------------------------ */
describe("OwnerDashboard - subscription card", () => {
  it("shows the plan and the usage of orders, products and categories", async () => {
    renderDashboard();
    await loaded();
    const c = card("Subscription & Products");
    expect(within(c).getByText("GROWTH")).toBeInTheDocument();
    expect(within(c).getByText("Active Plan")).toBeInTheDocument();
    expect(rowOf(c, "Plan Orders")).toHaveTextContent("40 / 100");
    expect(rowOf(c, "Products")).toHaveTextContent("60 / Unlimited");
    expect(rowOf(c, "Categories")).toHaveTextContent("9 / 10");
  });

  it("colours the usage bar green, yellow and red by how full it is", async () => {
    setupApi({
      subscription: {
        currentPlan: "GROWTH",
        orders: { used: 10, limit: 100 },
        products: { used: 60, limit: 100 },
        categories: { used: 90, limit: 100 },
      },
    });
    renderDashboard();
    await loaded();
    const c = card("Subscription & Products");
    const bar = (label) => rowOf(c, label).parentElement.querySelector(".h-full");
    expect(bar("Plan Orders").className).toContain("bg-green-500");
    expect(bar("Products").className).toContain("bg-yellow-500");
    expect(bar("Categories").className).toContain("bg-red-500");
    expect(bar("Categories").style.width).toBe("90%");
  });

  it("caps the bar at 100% and shows '1000+' for very large limits", async () => {
    setupApi({
      subscription: {
        currentPlan: "BUSINESS",
        orders: { used: 150, limit: 100 },
        products: { used: 5, limit: 5000 },
        categories: { used: 1, limit: 10 },
      },
    });
    renderDashboard();
    await loaded();
    const c = card("Subscription & Products");
    expect(rowOf(c, "Products")).toHaveTextContent("5 / 1000+");
    expect(rowOf(c, "Plan Orders").parentElement.querySelector(".h-full").style.width).toBe("100%");
  });

  it("shows 'Not available' for a limit that the plan does not report", async () => {
    setupApi({ subscription: { currentPlan: "RETAIL", orders: {}, products: { used: 1, limit: 10 }, categories: { used: 1, limit: 10 } } });
    renderDashboard();
    await loaded();
    const c = card("Subscription & Products");
    expect(rowOf(c, "Plan Orders")).toHaveTextContent("Not available");
    expect(rowOf(c, "Plan Orders").parentElement.querySelector(".h-full").className).toContain("bg-gray-300");
  });

  it("explains when subscription details are missing and shows the FREE plan", async () => {
    setupApi({ subscription: null });
    renderDashboard();
    await loaded();
    const c = card("Subscription & Products");
    expect(within(c).getByText("FREE")).toBeInTheDocument();
    expect(within(c).getByText(/Subscription details are not available/)).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("OwnerDashboard - revenue and order charts", () => {
  it("shows the revenue and order charts for a plan that allows the month range", async () => {
    renderDashboard();
    await loaded();
    expect(await screen.findByTestId("line-chart")).toBeInTheDocument();
    expect(await screen.findByTestId("bar-chart")).toBeInTheDocument();
  });

  it("requests the monthly revenue trend and 30 days of orders by default", async () => {
    renderDashboard();
    await loaded();
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith("/api/owner/earnings/revenue-trend?range=month");
      expect(api.get).toHaveBeenCalledWith("/api/owner/owner/dashboard/orders-chart?days=30");
    });
  });

  it("groups the monthly revenue into Week 1 to Week 4 and fills the gaps with 0", async () => {
    renderDashboard();
    await loaded();
    const chart = await screen.findByTestId("line-chart");
    await waitFor(() => {
      expect(JSON.parse(chart.dataset.points)).toEqual([
        { label: "Week 1", value: 100 },
        { label: "Week 2", value: 0 },
        { label: "Week 3", value: 0 },
        { label: "Week 4", value: 0 },
      ]);
    });
  });

  it("groups monthly orders the same way", async () => {
    renderDashboard();
    await loaded();
    const chart = await screen.findByTestId("bar-chart");
    await waitFor(() => {
      expect(JSON.parse(chart.dataset.points)[0]).toEqual({ label: "Week 1", value: 4 });
    });
  });

  it("switching the revenue range to Year fetches the yearly trend with 12 months", async () => {
    setupApi({ revenueTrend: [{ date: "2025-03-15", revenue: 700 }] });
    renderDashboard();
    await loaded();
    await screen.findByTestId("line-chart");
    const revenue = screen.getByText("Revenue Overview").closest("div.rounded-3xl");
    fireEvent.click(within(revenue).getByRole("button", { name: /Year/ }));
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/owner/earnings/revenue-trend?range=year"));
    await waitFor(() => {
      const pts = JSON.parse(screen.getByTestId("line-chart").dataset.points);
      expect(pts).toHaveLength(12);
      expect(pts.find((p) => p.label === "Mar").value).toBe(700);
    });
  });

  it("the range choice also changes the orders chart (365 days)", async () => {
    renderDashboard();
    await loaded();
    await screen.findByTestId("bar-chart");
    const orders = screen.getByText("Orders Overview").closest("div.rounded-3xl");
    fireEvent.click(within(orders).getByRole("button", { name: /Year/ }));
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/owner/owner/dashboard/orders-chart?days=365"));
  });

  it("week range uses weekday names", async () => {
    setupApi({ revenueTrend: [{ date: "2025-03-03", revenue: 90 }] }); // a Monday
    renderDashboard();
    await loaded();
    await screen.findByTestId("line-chart");
    const revenue = screen.getByText("Revenue Overview").closest("div.rounded-3xl");
    fireEvent.click(within(revenue).getByRole("button", { name: /Week/ }));
    await waitFor(() => {
      const pts = JSON.parse(screen.getByTestId("line-chart").dataset.points);
      expect(pts.map((p) => p.label)).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
      expect(pts[0].value).toBe(90);
    });
  });

  it("locks both charts on the FREE plan", async () => {
    setupApi({ subscription: { ...defaults().subscription, currentPlan: "FREE" } });
    renderDashboard();
    await loaded();
    expect(screen.getByText("Revenue Analytics")).toBeInTheDocument();
    expect(screen.getByText("Upgrade your plan to view revenue trends")).toBeInTheDocument();
    expect(screen.getByText("Order Analytics")).toBeInTheDocument();
    expect(screen.getByText("Upgrade to unlock order trends")).toBeInTheDocument();
    expect(screen.queryByTestId("line-chart")).toBeNull();
  });

  it("allows the charts on the RETAIL plan for the month range", async () => {
    setupApi({ subscription: { ...defaults().subscription, currentPlan: "RETAIL" } });
    renderDashboard();
    await loaded();
    expect(await screen.findByTestId("line-chart")).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("OwnerDashboard - other widgets", () => {
  it("shows the QR card", async () => {
    renderDashboard();
    await loaded();
    expect(screen.getByTestId("qr-card")).toBeInTheDocument();
  });

  it("shows the payment split with percentages from the payment counts", async () => {
    renderDashboard();
    await loaded();
    const pie = screen.getByTestId("pie");
    expect(JSON.parse(pie.dataset.points)).toEqual([
      { name: "COD", value: 6, percentage: 60 },
      { name: "UPI", value: 4, percentage: 40 },
    ]);
    expect(screen.getByText("Total 10")).toBeInTheDocument();
  });

  it("shows the stock report, top sellers and recent orders", async () => {
    renderDashboard();
    await loaded();
    expect(screen.getByText("Warehouse Stock")).toBeInTheDocument();
    expect(screen.getByText("Top Selling Products")).toBeInTheDocument();
    expect(screen.getByText("Rice")).toBeInTheDocument();
    expect(screen.getByText("Recent Orders")).toBeInTheDocument();
    expect(screen.getByText("#11")).toBeInTheDocument();
  });

  it("locks the payment, stock and top-seller widgets when no subscription is returned", async () => {
    setupApi({ subscription: null });
    renderDashboard();
    await loaded();
    expect(screen.getByText("Upgrade to unlock payment split analytics")).toBeInTheDocument();
    expect(screen.getByText("Upgrade to unlock stock report analytics")).toBeInTheDocument();
    expect(screen.getByText("Upgrade to unlock top selling products analytics")).toBeInTheDocument();
    expect(screen.queryByTestId("pie")).toBeNull();
  });

  it("always shows recent orders", async () => {
    setupApi({ subscription: null, recent: [] });
    renderDashboard();
    await loaded();
    expect(screen.getByText("No recent orders found")).toBeInTheDocument();
  });

  it("shows the help assistant", async () => {
    renderDashboard();
    await loaded();
    expect(screen.getByTestId("help-assistant")).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("OwnerDashboard - onboarding tour", () => {
  it("does not show the tour for an owner who finished onboarding", async () => {
    renderDashboard();
    await loaded();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/shop/onboarding/status"));
    expect(screen.queryByTestId("tour")).toBeNull();
  });

  it("shows the tour for an owner who has not finished, and hides it when finished", async () => {
    setupApi({ onboardingCompleted: false });
    renderDashboard();
    await loaded();
    expect(await screen.findByTestId("tour")).toBeInTheDocument();
    fireEvent.click(screen.getByText("finish-tour"));
    expect(screen.queryByTestId("tour")).toBeNull();
  });

  it("carries on when the onboarding status cannot be loaded", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const original = api.get.getMockImplementation();
    api.get.mockImplementation((url) => (url === "/shop/onboarding/status" ? Promise.reject(new Error("500")) : original(url)));
    renderDashboard();
    await loaded();
    await waitFor(() => expect(err).toHaveBeenCalled());
    expect(screen.queryByTestId("tour")).toBeNull();
    err.mockRestore();
  });
});

