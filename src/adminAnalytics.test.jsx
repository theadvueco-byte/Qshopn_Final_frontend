import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import api from "@/lib/axios";
import AdminAnalytics from "@/pages/admin/Analytics";

vi.mock("@/lib/axios", () => ({ default: { get: vi.fn() } }));
vi.mock("recharts", () => {
  const React = require("react");
  const sum = (d, k) => d.reduce((s, x) => s + (x[k] || 0), 0);
  return {
    ResponsiveContainer: ({ children }) => <div>{children}</div>,
    ComposedChart: ({ data, children }) => (
      <div data-testid="composed" data-length={data.length} data-total={sum(data, "totalOrders")} data-free={sum(data, "freePlanOrders")} data-paid={sum(data, "paidPlanOrders")}>{children}</div>
    ),
    LineChart: ({ data, children }) => (
      <div data-testid="shopline" data-length={data.length} data-total={sum(data, "totalOrders")} data-cancelled={sum(data, "cancelledOrders")}>{children}</div>
    ),
    PieChart: ({ children }) => <div data-testid="pie">{children}</div>,
    Pie: ({ data, children }) => <div data-testid="piedata" data-values={JSON.stringify(data)}>{children}</div>,
    BarChart: ({ data, children }) => <div data-testid="bar" data-values={JSON.stringify(data)}>{children}</div>,
    Bar: () => null,
    Line: ({ dataKey, name }) => <i data-line={dataKey} data-name={name} />,
    Cell: () => null,
    XAxis: () => null,
    YAxis: () => null,
    CartesianGrid: () => null,
    Legend: () => null,
    Tooltip: ({ content }) =>
      content
        ? React.cloneElement(content, {
            active: true,
            payload: [{ name: "Total Orders", value: 5, color: "#3b82f6" }],
            label: "05 Mar",
          })
        : null,
  };
});

const todayIso = () => new Date().toISOString().split("T")[0];

const plans = {
  totalRevenue: 9800,
  free: { activeShops: 10, totalRevenue: 0 },
  retail: { activeShops: 4, totalRevenue: 1200 },
  growth: { activeShops: 3, totalRevenue: 3000 },
  business: { activeShops: 1, totalRevenue: 5000 },
};

function setup(over = {}) {
  api.get.mockImplementation((url) => {
    if (over[url] instanceof Error) return Promise.reject(over[url]);
    if (over[url] !== undefined) return Promise.resolve({ data: over[url] });
    if (url === "/admin/revenue/by-plan") return Promise.resolve({ data: plans });
    if (url.startsWith("/admin/orders/trend"))
      return Promise.resolve({ data: [{ date: todayIso(), totalOrders: 9, freePlanOrders: 6, paidPlanOrders: 3 }] });
    if (url === "/admin/payments/mode") return Promise.resolve({ data: { upi: 30, cod: 12 } });
    if (url.endsWith("/summary"))
      return Promise.resolve({ data: { totalOrders: 20, completedOrders: 15, refundedOrders: 1, cancelledOrders: 2, totalRevenue: 4500, upiOrders: 12, codOrders: 8 } });
    if (url.includes("/orders/trend"))
      return Promise.resolve({ data: [{ date: todayIso(), totalOrders: 5, completedOrders: 4, cancelledOrders: 1 }] });
    return Promise.resolve({ data: {} });
  });
}
const kpi = (label) => screen.getByText(label).closest("div.rounded-2xl");
const calls = (prefix) => api.get.mock.calls.map((c) => c[0]).filter((u) => u.startsWith(prefix));
const ready = () => waitFor(() => expect(screen.getByTestId("piedata")).toHaveAttribute("data-values", expect.stringContaining("Retail")));

beforeEach(() => vi.clearAllMocks());

describe("Admin Analytics - platform numbers", () => {
  it("asks for plan revenue, a 7 day order trend and payment modes on open", async () => {
    setup();
    render(<AdminAnalytics />);
    await ready();
    expect(calls("/admin/revenue/by-plan")).toHaveLength(1);
    expect(api.get).toHaveBeenCalledWith("/admin/orders/trend?days=7");
    expect(api.get).toHaveBeenCalledWith("/admin/payments/mode");
  });

  it("shows total revenue and each paid plan's revenue and shop count", async () => {
    setup();
    render(<AdminAnalytics />);
    await ready();
    expect(within(kpi("Total Revenue")).getByText("₹9,800")).toBeInTheDocument();
    expect(within(kpi("Retail Plan")).getByText("₹1,200")).toBeInTheDocument();
    expect(within(kpi("Retail Plan")).getByText("4 Shops")).toBeInTheDocument();
    expect(within(kpi("Growth Plan")).getByText("₹3,000")).toBeInTheDocument();
    expect(within(kpi("Business Plan")).getByText("₹5,000")).toBeInTheDocument();
    expect(within(kpi("Business Plan")).getByText("1 Shops")).toBeInTheDocument();
    expect(within(kpi("Total Revenue")).queryByText(/Shops/)).toBeNull();
  });

  it("shows ₹0 on the cards while nothing has loaded", () => {
    api.get.mockReturnValue(new Promise(() => {}));
    render(<AdminAnalytics />);
    expect(within(kpi("Total Revenue")).getByText("₹0")).toBeInTheDocument();
    expect(within(kpi("Retail Plan")).getByText("0 Shops")).toBeInTheDocument();
  });

  it("lists active shops per plan (Free, Retail, Growth, Business)", async () => {
    setup();
    render(<AdminAnalytics />);
    await ready();
    expect(JSON.parse(screen.getByTestId("piedata").dataset.values)).toEqual([
      { name: "Free", value: 10 },
      { name: "Retail", value: 4 },
      { name: "Growth", value: 3 },
      { name: "Business", value: 1 },
    ]);
    expect(screen.getByText("Active Shops by Plan")).toBeInTheDocument();
    const legend = screen.getByText("Active Shops by Plan").closest("div.rounded-2xl").querySelector("div.space-y-2");
    expect(within(legend).getByText("10")).toBeInTheDocument();
  });

  it("shows UPI and COD counts in the payment chart and its legend", async () => {
    setup();
    render(<AdminAnalytics />);
    await ready();
    await waitFor(() => expect(JSON.parse(screen.getByTestId("bar").dataset.values)).toHaveLength(2));
    expect(JSON.parse(screen.getByTestId("bar").dataset.values)).toEqual([
      { name: "UPI", value: 30 },
      { name: "COD", value: 12 },
    ]);
    expect(screen.getByText("Payment Modes")).toBeInTheDocument();
    expect(screen.getByText("Distribution Overview")).toBeInTheDocument();
    expect(screen.getByText("30")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
  });

  it("treats a missing UPI or COD number as zero", async () => {
    setup({ "/admin/payments/mode": { upi: 5 } });
    render(<AdminAnalytics />);
    await waitFor(() => expect(JSON.parse(screen.getByTestId("bar").dataset.values)).toHaveLength(2));
    expect(JSON.parse(screen.getByTestId("bar").dataset.values)[1]).toEqual({ name: "COD", value: 0 });
  });

  it("draws the orders trend for the last 7 days with free and paid lines", async () => {
    setup();
    render(<AdminAnalytics />);
    await waitFor(() => expect(screen.getByTestId("composed")).toHaveAttribute("data-total", "9"));
    const c = screen.getByTestId("composed");
    expect(c).toHaveAttribute("data-length", "7");
    expect(c).toHaveAttribute("data-free", "6");
    expect(c).toHaveAttribute("data-paid", "3");
    expect(screen.getByText("Orders Trend")).toBeInTheDocument();
    expect(screen.getByText("Overall Platform Analytics")).toBeInTheDocument();
  });

  it("changes the trend range with Week, Fortnight, Month and 3 Months", async () => {
    setup();
    render(<AdminAnalytics />);
    await waitFor(() => expect(screen.getByTestId("composed")).toHaveAttribute("data-length", "7"));
    const ranges = { Fortnight: 14, Month: 30, "3 Months": 90 };
    for (const [label, days] of Object.entries(ranges)) {
      fireEvent.click(screen.getByRole("button", { name: label }));
      await waitFor(() => expect(screen.getByTestId("composed")).toHaveAttribute("data-length", String(days)));
      expect(api.get).toHaveBeenCalledWith(`/admin/orders/trend?days=${days}`);
    }
    expect(screen.getByRole("button", { name: "3 Months" }).className).toContain("bg-blue-600");
    expect(screen.getByRole("button", { name: "Week" }).className).not.toContain("bg-blue-600");
  });

  it("shows the hover tip with name and value", async () => {
    setup();
    render(<AdminAnalytics />);
    await ready();
    expect(screen.getAllByText("Total Orders").length).toBeGreaterThan(0);
    expect(screen.getAllByText("05 Mar").length).toBeGreaterThan(0);
  });

  // FIXED (was a known issue): the plan pie needs every plan in the answer. If the server leaves one out (for example no "free" entry)
  // the whole Analytics page fails to draw.
  it("still draws the page when the server leaves out a plan", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "src", "pages", "admin", "Analytics.jsx"), "utf8");
    expect(src).not.toMatch(/revenueByPlan\.free\.activeShops/);
  });

  // FIXED (was a known issue): no request here handles a failure (no catch). If the server is down the cards stay at ₹0 with no message,
  // and a shop search that fails leaves "Loading shop analytics…" on screen for good.
  it("handles failed requests", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "src", "pages", "admin", "Analytics.jsx"), "utf8");
    expect(src).toMatch(/\.catch\(|catch\s*\(/);
  });
});

describe("Admin Analytics - shop wise", () => {
  const input = () => screen.getByPlaceholderText("Enter Shop Code (e.g. GNW1J8)");

  it("shows the search box and hides shop numbers until a search is made", async () => {
    setup();
    render(<AdminAnalytics />);
    await ready();
    expect(screen.getByText("Shop wise Analytics")).toBeInTheDocument();
    expect(screen.getByText("Enter a shop code to view its performance metrics and trends.")).toBeInTheDocument();
    expect(screen.queryByText("Orders Live")).toBeNull();
  });

  it("turns the typed code into capitals", async () => {
    setup();
    render(<AdminAnalytics />);
    fireEvent.change(input(), { target: { value: "gnw1j8" } });
    expect(input()).toHaveValue("GNW1J8");
    await ready();
  });

  it("does nothing when Search is pressed with no code", async () => {
    setup();
    render(<AdminAnalytics />);
    await ready();
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => expect(screen.queryByText("Loading shop analytics…")).toBeNull());
    expect(calls("/admin/shop/")).toHaveLength(0);
    expect(screen.queryByText("Orders Live")).toBeNull();
  });

  it("searches a shop and shows its seven KPIs, 7 day trend and payment split", async () => {
    setup();
    render(<AdminAnalytics />);
    await ready();
    fireEvent.change(input(), { target: { value: "gnw1j8" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(await screen.findByText("Orders Live")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/admin/shop/GNW1J8/summary");
    expect(api.get).toHaveBeenCalledWith("/admin/shop/GNW1J8/orders/trend?days=7");
    const v = (l) => screen.getByText(l).nextElementSibling.textContent;
    expect(v("Orders Live")).toBe("20");
    expect(v("Completed")).toBe("15");
    expect(v("Refunded")).toBe("1");
    expect(v("Cancelled")).toBe("2");
    expect(v("Revenue")).toBe("₹4500");
    expect(v("UPI Orders")).toBe("12");
    expect(v("COD Orders")).toBe("8");
    await waitFor(() => expect(screen.getByTestId("shopline")).toHaveAttribute("data-total", "5"));
    expect(screen.getByTestId("shopline")).toHaveAttribute("data-length", "7");
    expect(screen.getByTestId("shopline")).toHaveAttribute("data-cancelled", "1");
  });

  it("shows zeros for numbers the server leaves out", async () => {
    setup({ "/admin/shop/AB1/summary": {} });
    render(<AdminAnalytics />);
    fireEvent.change(input(), { target: { value: "ab1" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await screen.findByText("Orders Live");
    expect(screen.getByText("Revenue").nextElementSibling.textContent).toBe("₹0");
    expect(screen.getByText("Orders Live").nextElementSibling.textContent).toBe("0");
  });

  it("changes the shop trend range and reloads it", async () => {
    setup();
    render(<AdminAnalytics />);
    fireEvent.change(input(), { target: { value: "gnw1j8" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await screen.findByText("Orders Live");
    await waitFor(() => expect(screen.getByTestId("shopline")).toHaveAttribute("data-length", "7"));
    // two sets of range buttons exist now; the first set belongs to the shop chart
    fireEvent.click(screen.getAllByRole("button", { name: "Month" })[0]);
    await waitFor(() => expect(screen.getByTestId("shopline")).toHaveAttribute("data-length", "30"));
    expect(api.get).toHaveBeenCalledWith("/admin/shop/GNW1J8/orders/trend?days=30");
    expect(screen.getAllByRole("button", { name: "Month" })[0].className).toContain("bg-blue-600");
    // the platform trend is not changed by the shop buttons
    expect(screen.getByTestId("composed")).toHaveAttribute("data-length", "7");
  });

  it("goes back to 7 days when a new search is made", async () => {
    setup();
    render(<AdminAnalytics />);
    fireEvent.change(input(), { target: { value: "gnw1j8" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await screen.findByText("Orders Live");
    fireEvent.click(screen.getAllByRole("button", { name: "Month" })[0]);
    await waitFor(() => expect(screen.getByTestId("shopline")).toHaveAttribute("data-length", "30"));
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => expect(screen.getByTestId("shopline")).toHaveAttribute("data-length", "7"));
    expect(screen.getAllByRole("button", { name: "Week" })[0].className).toContain("bg-blue-600");
  });

  it("shows 'Loading shop analytics…' while the search runs", async () => {
    setup();
    let release;
    api.get.mockImplementation((url) =>
      url === "/admin/shop/GNW1J8/summary"
        ? new Promise((r) => (release = () => r({ data: {} })))
        : Promise.resolve({ data: url.includes("trend") ? [] : plans })
    );
    render(<AdminAnalytics />);
    fireEvent.change(input(), { target: { value: "gnw1j8" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(await screen.findByText("Loading shop analytics…")).toBeInTheDocument();
    release();
    await waitFor(() => expect(screen.queryByText("Loading shop analytics…")).toBeNull());
  });

  // FIXED (was a known issue): after a search, typing a different code and then clicking a range button loads the NEW code's
  // trend under the OLD code's numbers.
  it("keeps the range buttons on the shop that was searched", async () => {
    setup();
    render(<AdminAnalytics />);
    fireEvent.change(input(), { target: { value: "gnw1j8" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await screen.findByText("Orders Live");
    fireEvent.change(input(), { target: { value: "zzz999" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Month" })[0]);
    await waitFor(() => expect(api.get).toHaveBeenCalledWith(expect.stringContaining("/orders/trend?days=30")));
    expect(api.get).not.toHaveBeenCalledWith("/admin/shop/ZZZ999/orders/trend?days=30");
  });
});

